import { getAdminDb } from "./firebase-admin";
import type {
  BulkTier,
  DealerPricing,
  OrderItem,
  OrderType,
  Product,
  UserProfile,
} from "@/types";

export interface CartRequestItem {
  productId: string;
  quantity: number;
}

export interface ComputedOrderPricing {
  orderType: OrderType;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  referralPointsUsed: number;
  deliveryFee: number;
  totalAmount: number;
}

function resolveDealerUnitPrice(pricing: DealerPricing, quantity: number): number {
  let unitPrice = pricing.wholesalePrice;
  const tiers: BulkTier[] = Array.isArray(pricing.bulkTiers) ? pricing.bulkTiers : [];
  for (const tier of tiers) {
    if (quantity >= tier.minQty && tier.unitPrice < unitPrice) {
      unitPrice = tier.unitPrice;
    }
  }
  return Math.round(unitPrice);
}

/**
 * Authoritatively computes order line items, wholesale/bulk-tier discounts,
 * MOQ enforcement, stock verification, delivery fee, and referral redemption
 * on the server from Firestore documents. Never trusts client totals or prices.
 */
export async function computeServerOrderPricing(params: {
  user: UserProfile;
  requestedItems: CartRequestItem[];
  redeemPoints?: number;
}): Promise<ComputedOrderPricing> {
  const { user, requestedItems, redeemPoints = 0 } = params;

  if (requestedItems.length === 0) {
    throw new Error("Order must contain at least one item.");
  }

  // Deduplicate product quantities
  const qtyByProduct = new Map<string, number>();
  for (const item of requestedItems) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > 500) {
      throw new Error(`Invalid quantity for product ${item.productId}.`);
    }
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.quantity);
  }

  const isApprovedDealer = user.role === "dealer" && user.dealerStatus === "approved";
  if (user.role === "dealer" && !isApprovedDealer) {
    throw new Error("Dealer account is pending admin approval and cannot place bulk orders yet.");
  }

  const orderType: OrderType = isApprovedDealer ? "bulk" : "retail";
  const db = getAdminDb();

  const items: OrderItem[] = [];
  let subtotal = 0;

  for (const [productId, quantity] of qtyByProduct.entries()) {
    const productSnap = await db.collection("products").doc(productId).get();
    if (!productSnap.exists) {
      throw new Error(`Product not found: ${productId}`);
    }

    const product = productSnap.data() as Product;
    if (!product.isActive) {
      throw new Error(`Product is currently unavailable: ${product.name}`);
    }
    if (product.stock < quantity) {
      throw new Error(
        `Insufficient stock for ${product.name}. Available: ${product.stock}, requested: ${quantity}.`
      );
    }

    let unitPrice = Math.round(product.retailPrice);

    if (orderType === "bulk") {
      const pricingSnap = await db.collection("dealerPricing").doc(productId).get();
      if (!pricingSnap.exists) {
        throw new Error(`Wholesale pricing not configured for ${product.name}.`);
      }
      const dealerPricing = pricingSnap.data() as DealerPricing;
      if (quantity < dealerPricing.minOrderQty) {
        throw new Error(
          `${product.name} requires a minimum order quantity (MOQ) of ${dealerPricing.minOrderQty} units for dealers.`
        );
      }
      unitPrice = resolveDealerUnitPrice(dealerPricing, quantity);
    }

    const lineTotal = unitPrice * quantity;
    subtotal += lineTotal;

    items.push({
      productId,
      sku: product.sku,
      name: product.name,
      imageUrl: product.imageUrl,
      unitPrice,
      quantity,
      lineTotal,
    });
  }

  // Referral points redemption (1 point = ₹1, capped at 20% of subtotal, customers only)
  let referralPointsUsed = 0;
  let discountAmount = 0;
  if (orderType === "retail" && redeemPoints > 0) {
    const available = Math.max(0, Math.floor(user.referralPoints || 0));
    const maxRedeem = Math.floor(subtotal * 0.2);
    referralPointsUsed = Math.min(Math.floor(redeemPoints), available, maxRedeem);
    discountAmount = referralPointsUsed;
  }

  // Delivery fee rules
  const deliveryFee =
    orderType === "bulk"
      ? subtotal >= 15000
        ? 0
        : 499
      : subtotal >= 999
        ? 0
        : 99;

  const totalAmount = Math.max(1, Math.round(subtotal - discountAmount + deliveryFee));

  return {
    orderType,
    items,
    subtotal,
    discountAmount,
    referralPointsUsed,
    deliveryFee,
    totalAmount,
  };
}
