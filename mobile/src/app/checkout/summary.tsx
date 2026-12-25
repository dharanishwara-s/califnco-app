import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { MapPin, ShieldCheck } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useProducts } from "@/hooks/useProducts";
import { apiRequest } from "@/lib/api";
import { openRazorpayCheckout } from "@/lib/razorpay";
import { formatINR } from "@/lib/format";
import { computeDeliveryFee, getEffectiveUnitPrice, toSafeNumber } from "@/lib/pricing";

interface CreateOrderResponse {
  orderId: string;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amountPaise: number;
  pricing: {
    subtotal: number;
    discountAmount: number;
    deliveryFee: number;
    totalAmount: number;
  };
}

export default function CheckoutSummaryScreen() {
  const router = useRouter();
  const { profile, isApprovedDealer } = useAuth();
  const { items, selectedAddress } = useCart();
  const { products } = useProducts();
  const { theme } = useTheme();

  const [usePoints, setUsePoints] = useState(false);
  const [paying, setPaying] = useState(false);

  const enriched = items
    .map((ci) => ({
      ...ci,
      quantity: Math.max(1, Math.floor(toSafeNumber(ci.quantity, 1))),
      product: products.find((p) => p.id === ci.productId),
    }))
    .filter((i): i is typeof i & { product: NonNullable<typeof i.product> } => Boolean(i.product));

  const subtotal = enriched.reduce((sum, i) => {
    const unit = getEffectiveUnitPrice(i.product, i.quantity, isApprovedDealer);
    return sum + unit * i.quantity;
  }, 0);

  const maxPts = Math.min(
    toSafeNumber(profile?.referralPoints, 0),
    Math.floor(subtotal * 0.2)
  );
  const delivery = computeDeliveryFee(subtotal, isApprovedDealer);
  const estDiscount = !isApprovedDealer && usePoints ? maxPts : 0;
  const estTotal = subtotal > 0 ? Math.max(1, subtotal - estDiscount + delivery) : 0;

  const handlePay = async () => {
    if (!selectedAddress) {
      Alert.alert("Address missing", "Please pick a delivery address first.");
      router.replace("/checkout/address");
      return;
    }
    if (enriched.length === 0) {
      Alert.alert("Cart empty", "Add products before checking out.");
      return;
    }

    setPaying(true);
    try {
      console.log("[RAZORPAY_DEBUG] Creating order...", {
        itemCount: enriched.length,
        redeemPoints: !isApprovedDealer && usePoints ? maxPts : 0,
        hasAddress: Boolean(selectedAddress),
      });

      // Step 1: Server computes authoritative total & creates Razorpay order
      const created = await apiRequest<CreateOrderResponse>(
        "/api/razorpay/create-order",
        {
          body: {
            items: enriched.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
            })),
            deliveryAddress: selectedAddress,
            redeemPoints: !isApprovedDealer && usePoints ? maxPts : 0,
          },
        }
      );

      console.log("[RAZORPAY_DEBUG] Order created:", {
        orderId: created?.orderId,
        razorpayOrderId: created?.razorpayOrderId,
        razorpayKeyPrefix: created?.razorpayKeyId?.slice(0, 12),
        amountPaise: created?.amountPaise,
      });

      // Step 2: Launch Razorpay Test Mode Checkout SDK
      const payment = await openRazorpayCheckout({
        keyId: created.razorpayKeyId,
        razorpayOrderId: created.razorpayOrderId,
        amountPaise: created.amountPaise,
        orderId: created.orderId,
        userName: profile?.name || "Customer",
        userEmail: profile?.email || "",
        userPhone: profile?.phone || "",
      });

      console.log("[RAZORPAY_DEBUG] Payment succeeded, verifying...", {
        orderId: created.orderId,
        paymentId: payment.razorpay_payment_id,
      });

      // Step 3: Server verifies HMAC signature, marks paid & triggers FCM/Email/SMS
      await apiRequest("/api/razorpay/verify-payment", {
        body: {
          orderId: created.orderId,
          razorpay_order_id: payment.razorpay_order_id,
          razorpay_payment_id: payment.razorpay_payment_id,
          razorpay_signature: payment.razorpay_signature,
        },
      });

      router.replace({
        pathname: "/checkout/success",
        params: {
          orderId: created.orderId,
          total: String(created.pricing.totalAmount),
          paymentId: payment.razorpay_payment_id,
        },
      });
    } catch (err) {
      console.error("[RAZORPAY_DEBUG] Checkout error:", err);
      const msg =
        err && typeof err === "object" && "description" in err
          ? String((err as { description: string }).description)
          : err instanceof Error
            ? err.message
            : "Payment cancelled or failed.";
      Alert.alert("Checkout", msg);
    } finally {
      setPaying(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.content}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.rowStart}>
          <MapPin size={16} color={theme.brand} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "800", color: theme.text, fontSize: 13 }}>
              {selectedAddress?.label || "Delivery Address"}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 2 }}>
              {selectedAddress
                ? `${selectedAddress.line1}, ${selectedAddress.city}, ${selectedAddress.state} - ${selectedAddress.pincode}`
                : "Not selected"}
            </Text>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.section, { color: theme.text }]}>
          Items ({enriched.length})
        </Text>
        {enriched.map((i) => {
          const unit = getEffectiveUnitPrice(i.product, i.quantity, isApprovedDealer);
          return (
            <View key={i.productId} style={styles.line}>
              <Text style={{ flex: 1, color: theme.text, fontSize: 13 }} numberOfLines={1}>
                {i.quantity} × {i.product.name}
              </Text>
              <Text style={{ fontWeight: "700", color: theme.text, fontSize: 13 }}>
                {formatINR(unit * i.quantity)}
              </Text>
            </View>
          );
        })}
      </View>

      {!isApprovedDealer && maxPts > 0 && (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.line}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "700", color: theme.text, fontSize: 13 }}>
                Redeem Referral Points
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                Save up to {formatINR(maxPts)} on this order
              </Text>
            </View>
            <Switch value={usePoints} onValueChange={setUsePoints} />
          </View>
        </View>
      )}

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.line}>
          <Text style={{ color: theme.textMuted }}>Subtotal</Text>
          <Text style={{ color: theme.text, fontWeight: "700" }}>{formatINR(subtotal)}</Text>
        </View>
        {estDiscount > 0 && (
          <View style={styles.line}>
            <Text style={{ color: theme.success }}>Referral Discount</Text>
            <Text style={{ color: theme.success, fontWeight: "700" }}>
              -{formatINR(estDiscount)}
            </Text>
          </View>
        )}
        <View style={styles.line}>
          <Text style={{ color: theme.textMuted }}>Delivery</Text>
          <Text style={{ color: delivery === 0 ? theme.success : theme.text, fontWeight: "700" }}>
            {delivery === 0 ? "FREE" : formatINR(delivery)}
          </Text>
        </View>
        <View style={[styles.line, { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 10 }]}>
          <Text style={{ fontWeight: "800", fontSize: 16, color: theme.text }}>
            Payable Total
          </Text>
          <Text style={{ fontWeight: "900", fontSize: 18, color: theme.brand }}>
            {formatINR(estTotal)}
          </Text>
        </View>
      </View>

      <View style={styles.secureNote}>
        <ShieldCheck size={14} color={theme.success} />
        <Text style={{ fontSize: 11, color: theme.textMuted }}>
          Totals & payment signature are verified on the server (Razorpay Test Mode).
        </Text>
      </View>

      <Pressable
        disabled={paying}
        onPress={handlePay}
        style={[
          styles.payBtn,
          {
            backgroundColor: isApprovedDealer ? theme.wholesale : theme.brand,
            opacity: paying ? 0.65 : 1,
          },
        ]}
      >
        {paying ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>
            Pay {formatINR(estTotal)} with Razorpay (Test)
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  rowStart: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  section: { fontSize: 14, fontWeight: "800" },
  line: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  secureNote: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  payBtn: { borderRadius: 13, paddingVertical: 15, alignItems: "center" },
});
