import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCart } from "@/contexts/CartContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useProducts } from "@/hooks/useProducts";
import { formatINR } from "@/lib/format";
import { computeDeliveryFee, getEffectiveUnitPrice, toSafeNumber } from "@/lib/pricing";

export default function CustomerCartScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { items, setItemQuantity, removeItem } = useCart();
  const { products } = useProducts();

  const enriched = items
    .map((ci) => ({
      ...ci,
      quantity: Math.max(1, Math.floor(toSafeNumber(ci.quantity, 1))),
      product: products.find((p) => p.id === ci.productId),
    }))
    .filter((i): i is typeof i & { product: NonNullable<typeof i.product> } => Boolean(i.product));

  const subtotal = enriched.reduce(
    (sum, i) => sum + getEffectiveUnitPrice(i.product, i.quantity, false) * i.quantity,
    0
  );
  const deliveryFee = computeDeliveryFee(subtotal, false);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Your Cart</Text>
      </View>

      {enriched.length === 0 ? (
        <View style={styles.emptyWrap}>
          <ShoppingCart size={44} color={theme.textMuted} />
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            Your cart is empty.
          </Text>
          <Pressable
            onPress={() => router.push("/(customer)/home")}
            style={[styles.browseBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.browseBtnText}>Browse Catalog</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.list}>
            {enriched.map(({ product, quantity }) => (
              <View
                key={product.id}
                style={[
                  styles.itemCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                {product.imageUrl ? (
                  <Image source={{ uri: product.imageUrl }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, { backgroundColor: theme.surfaceMuted }]} />
                )}
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.itemName, { color: theme.text }]} numberOfLines={2}>
                    {product.name}
                  </Text>
                  <Text style={[styles.itemPrice, { color: theme.brand }]}>
                    {formatINR(product.retailPrice)}
                  </Text>
                  <View style={styles.qtyRow}>
                    <Pressable
                      onPress={() => setItemQuantity(product.id, quantity - 1)}
                      style={[styles.stepBtn, { borderColor: theme.border }]}
                    >
                      <Minus size={14} color={theme.text} />
                    </Pressable>
                    <Text style={[styles.qtyText, { color: theme.text }]}>{quantity}</Text>
                    <Pressable
                      onPress={() => setItemQuantity(product.id, quantity + 1)}
                      style={[styles.stepBtn, { borderColor: theme.border }]}
                    >
                      <Plus size={14} color={theme.text} />
                    </Pressable>
                    <Pressable
                      onPress={() => removeItem(product.id)}
                      style={{ marginLeft: "auto" }}
                      hitSlop={8}
                    >
                      <Trash2 size={16} color={theme.danger} />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>

          <View
            style={[
              styles.footer,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.sumRow}>
              <Text style={{ color: theme.textMuted }}>Subtotal</Text>
              <Text style={{ color: theme.text, fontWeight: "700" }}>{formatINR(subtotal)}</Text>
            </View>
            <View style={styles.sumRow}>
              <Text style={{ color: theme.textMuted }}>Delivery</Text>
              <Text style={{ color: deliveryFee === 0 ? theme.success : theme.text, fontWeight: "700" }}>
                {deliveryFee === 0 ? "FREE" : formatINR(deliveryFee)}
              </Text>
            </View>
            <View style={styles.sumRow}>
              <Text style={{ color: theme.text, fontWeight: "800", fontSize: 16 }}>Estimated Total</Text>
              <Text style={{ color: theme.text, fontWeight: "800", fontSize: 16 }}>
                {formatINR(subtotal + deliveryFee)}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push("/checkout/address")}
              style={[styles.checkoutBtn, { backgroundColor: theme.brand }]}
            >
              <Text style={styles.checkoutText}>Pick Delivery Address →</Text>
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { padding: 16, paddingBottom: 8 },
  title: { fontSize: 22, fontWeight: "800" },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText: { fontSize: 15 },
  browseBtn: { borderRadius: 12, paddingHorizontal: 20, paddingVertical: 11 },
  browseBtnText: { color: "#fff", fontWeight: "700" },
  list: { padding: 16, gap: 12, paddingBottom: 24 },
  itemCard: {
    flexDirection: "row",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  thumb: { width: 76, height: 76, borderRadius: 12 },
  itemName: { fontSize: 13, fontWeight: "700" },
  itemPrice: { fontSize: 14, fontWeight: "800" },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: { fontSize: 14, fontWeight: "700", minWidth: 20, textAlign: "center" },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    gap: 8,
  },
  sumRow: { flexDirection: "row", justifyContent: "space-between", fontSize: 14 },
  checkoutBtn: {
    marginTop: 8,
    borderRadius: 13,
    paddingVertical: 13,
    alignItems: "center",
  },
  checkoutText: { color: "#fff", fontWeight: "800", fontSize: 15 },
});
