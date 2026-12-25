import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Minus, Plus, Trash2 } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCart } from "@/contexts/CartContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useProducts } from "@/hooks/useProducts";
import { formatINR } from "@/lib/format";

function effectiveDealerPrice(
  product: { wholesalePrice?: number; retailPrice: number; bulkTiers?: { minQty: number; unitPrice: number }[] },
  qty: number
) {
  let price = product.wholesalePrice ?? product.retailPrice;
  for (const tier of product.bulkTiers || []) {
    if (qty >= tier.minQty && tier.unitPrice < price) price = tier.unitPrice;
  }
  return price;
}

export default function DealerBulkCartScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { items, setItemQuantity, removeItem } = useCart();
  const { products } = useProducts();

  const enriched = items
    .map((ci) => ({
      ...ci,
      product: products.find((p) => p.id === ci.productId),
    }))
    .filter((i): i is typeof i & { product: NonNullable<typeof i.product> } => Boolean(i.product));

  const subtotal = enriched.reduce(
    (sum, i) => sum + effectiveDealerPrice(i.product, i.quantity) * i.quantity,
    0
  );
  const deliveryFee = subtotal >= 15000 || subtotal === 0 ? 0 : 499;
  const hasMoqIssue = enriched.some(
    (i) => i.quantity < (i.product.minOrderQty || 1)
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Bulk Order Cart</Text>
      </View>

      {enriched.length === 0 ? (
        <View style={styles.empty}>
          <Text style={{ color: theme.textMuted }}>Your bulk cart is empty.</Text>
          <Pressable
            onPress={() => router.push("/(dealer)/catalog")}
            style={[styles.btn, { backgroundColor: theme.wholesale }]}
          >
            <Text style={{ color: "#fff", fontWeight: "700" }}>Browse Wholesale Catalog</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.list}>
            {enriched.map(({ product, quantity }) => {
              const unit = effectiveDealerPrice(product, quantity);
              const moq = product.minOrderQty || 1;
              const belowMoq = quantity < moq;
              return (
                <View
                  key={product.id}
                  style={[
                    styles.card,
                    {
                      backgroundColor: theme.surface,
                      borderColor: belowMoq ? theme.danger : theme.border,
                    },
                  ]}
                >
                  {product.imageUrl ? (
                    <Image source={{ uri: product.imageUrl }} style={styles.thumb} />
                  ) : (
                    <View style={[styles.thumb, { backgroundColor: theme.surfaceMuted }]} />
                  )}
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
                      {product.name}
                    </Text>
                    <Text style={{ color: theme.wholesale, fontWeight: "800", fontSize: 13 }}>
                      {formatINR(unit)}/unit • Total {formatINR(unit * quantity)}
                    </Text>
                    {belowMoq && (
                      <Text style={{ color: theme.danger, fontSize: 11, fontWeight: "700" }}>
                        MOQ required: {moq} units
                      </Text>
                    )}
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
                        onPress={() => setItemQuantity(product.id, Math.max(moq, quantity + moq))}
                        style={[styles.moqChip, { backgroundColor: theme.wholesaleSoft }]}
                      >
                        <Text style={{ color: theme.wholesale, fontSize: 10, fontWeight: "800" }}>
                          +{moq}
                        </Text>
                      </Pressable>
                      <Pressable onPress={() => removeItem(product.id)} style={{ marginLeft: "auto" }}>
                        <Trash2 size={16} color={theme.danger} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.footer,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.row}>
              <Text style={{ color: theme.textMuted }}>Wholesale Subtotal</Text>
              <Text style={{ color: theme.text, fontWeight: "700" }}>{formatINR(subtotal)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={{ color: theme.textMuted }}>Freight (free ≥ ₹15,000)</Text>
              <Text style={{ color: deliveryFee === 0 ? theme.success : theme.text, fontWeight: "700" }}>
                {deliveryFee === 0 ? "FREE" : formatINR(deliveryFee)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={{ color: theme.text, fontWeight: "800", fontSize: 16 }}>Estimated Total</Text>
              <Text style={{ color: theme.wholesale, fontWeight: "800", fontSize: 16 }}>
                {formatINR(subtotal + deliveryFee)}
              </Text>
            </View>
            <Pressable
              disabled={hasMoqIssue}
              onPress={() => router.push("/checkout/address")}
              style={[
                styles.checkoutBtn,
                { backgroundColor: theme.wholesale, opacity: hasMoqIssue ? 0.5 : 1 },
              ]}
            >
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>
                {hasMoqIssue ? "Meet MOQ to Checkout" : "Proceed to Bulk Checkout →"}
              </Text>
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
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  btn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 11 },
  list: { padding: 16, gap: 12 },
  card: { flexDirection: "row", gap: 12, borderRadius: 16, borderWidth: 1, padding: 12 },
  thumb: { width: 72, height: 72, borderRadius: 12 },
  name: { fontSize: 13, fontWeight: "700" },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  stepBtn: { width: 28, height: 28, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  qtyText: { fontSize: 14, fontWeight: "700", minWidth: 24, textAlign: "center" },
  moqChip: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
  footer: { padding: 16, borderTopWidth: 1, gap: 8 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  checkoutBtn: { marginTop: 8, borderRadius: 13, paddingVertical: 13, alignItems: "center" },
});
