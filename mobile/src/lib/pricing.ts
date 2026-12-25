import type { Product } from "@/types";

export function toSafeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Mirrors server-side pricing in admin/src/lib/pricing.ts so cart, bulk-cart,
 * checkout summary, and Razorpay amountPaise stay 100% consistent.
 */
export function getEffectiveUnitPrice(
  product: Pick<Product, "retailPrice" | "wholesalePrice" | "bulkTiers">,
  quantity: number,
  isApprovedDealer: boolean
): number {
  const qty = Math.max(0, Math.floor(toSafeNumber(quantity, 0)));
  const retail = toSafeNumber(product.retailPrice, 0);

  if (!isApprovedDealer) {
    return Math.round(retail);
  }

  let unitPrice = toSafeNumber(product.wholesalePrice, retail);
  const tiers = Array.isArray(product.bulkTiers) ? product.bulkTiers : [];
  for (const tier of tiers) {
    const minQty = toSafeNumber(tier.minQty, Infinity);
    const tierPrice = toSafeNumber(tier.unitPrice, unitPrice);
    if (qty >= minQty && tierPrice < unitPrice) {
      unitPrice = tierPrice;
    }
  }
  return Math.round(unitPrice);
}

export function computeDeliveryFee(
  subtotal: number,
  isApprovedDealer: boolean
): number {
  if (subtotal <= 0) return 0;
  if (isApprovedDealer) {
    return subtotal >= 15000 ? 0 : 499;
  }
  return subtotal >= 999 ? 0 : 99;
}
