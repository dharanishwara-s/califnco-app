import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Droplets, Maximize2, Minus, Plus, Star } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useProducts } from "@/hooks/useProducts";
import { ImageLightbox } from "@/components/ImageLightbox";
import { formatINR } from "@/lib/format";

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isApprovedDealer } = useAuth();
  const { setItemQuantity, items } = useCart();
  const { theme } = useTheme();
  const { products, loading } = useProducts();

  const product = products.find((p) => p.id === id);
  const [qty, setQty] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (loading || !product) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={theme.brand} />
      </View>
    );
  }

  const moq = isApprovedDealer ? product.minOrderQty || 1 : 1;
  const effectiveQty = Math.max(moq, qty);
  const baseUnit =
    isApprovedDealer && product.wholesalePrice
      ? product.wholesalePrice
      : product.retailPrice;
  const unitPrice = (() => {
    if (!isApprovedDealer || !product.bulkTiers?.length) return baseUnit;
    let best = baseUnit;
    for (const tier of product.bulkTiers) {
      if (effectiveQty >= tier.minQty && tier.unitPrice < best) best = tier.unitPrice;
    }
    return best;
  })();

  const handleAdd = async () => {
    const existing = items.find((i) => i.productId === product.id)?.quantity || 0;
    await setItemQuantity(product.id, existing + effectiveQty);
    Alert.alert("Added to Cart", `${effectiveQty} × ${product.name}`, [
      { text: "Continue Shopping" },
      {
        text: "Go to Cart",
        onPress: () =>
          router.push(isApprovedDealer ? "/(dealer)/bulk-cart" : "/(customer)/cart"),
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable
          onPress={() => product.imageUrl && setLightboxOpen(true)}
          style={[styles.imageWrap, { backgroundColor: theme.surface }]}
        >
          {product.imageUrl ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={styles.image}
              resizeMode="contain"
            />
          ) : (
            <Droplets size={56} color={theme.brand} />
          )}
          {product.imageUrl && (
            <View style={styles.zoomHint}>
              <Maximize2 size={14} color="#fff" />
              <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>
                Tap to zoom
              </Text>
            </View>
          )}
        </Pressable>

        <View style={styles.body}>
          <Text style={[styles.sku, { color: theme.textMuted }]}>
            {product.sku} • {product.category.toUpperCase()} • {product.brand}
          </Text>
          <Text style={[styles.name, { color: theme.text }]}>{product.name}</Text>

          <View style={styles.ratingRow}>
            <Star size={14} color="#f59e0b" fill="#f59e0b" />
            <Text style={{ fontSize: 13, fontWeight: "700", color: theme.text }}>
              {product.rating.toFixed(1)}
            </Text>
            <Text style={{ fontSize: 12, color: theme.textMuted }}>
              ({product.reviewCount} reviews) • Stock: {product.stock}
            </Text>
          </View>

          <View style={styles.priceRow}>
            <Text
              style={[
                styles.price,
                { color: isApprovedDealer ? theme.wholesale : theme.brand },
              ]}
            >
              {formatINR(unitPrice)}
            </Text>
            <Text style={[styles.mrp, { color: theme.textMuted }]}>
              {formatINR(isApprovedDealer ? product.retailPrice : product.mrp)}
            </Text>
            {isApprovedDealer && (
              <View style={[styles.dealerTag, { backgroundColor: theme.wholesaleSoft }]}>
                <Text style={{ color: theme.wholesale, fontSize: 10, fontWeight: "800" }}>
                  WHOLESALE • MOQ {moq}
                </Text>
              </View>
            )}
          </View>

          {isApprovedDealer && product.bulkTiers && product.bulkTiers.length > 0 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Volume Bulk Tiers
              </Text>
              {product.bulkTiers.map((t) => (
                <View key={t.minQty} style={styles.specRow}>
                  <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                    {t.minQty}+ units
                  </Text>
                  <Text style={{ color: theme.wholesale, fontWeight: "800", fontSize: 13 }}>
                    {formatINR(t.unitPrice)} / unit
                  </Text>
                </View>
              ))}
            </View>
          )}

          <Text style={[styles.desc, { color: theme.text }]}>{product.description}</Text>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Specifications</Text>
            {Object.entries(product.specs || {}).map(([k, v]) => (
              <View key={k} style={styles.specRow}>
                <Text style={{ color: theme.textMuted, fontSize: 13 }}>{k}</Text>
                <Text style={{ color: theme.text, fontWeight: "600", fontSize: 13 }}>{v}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.qtyWrap}>
          <Pressable
            onPress={() => setQty(Math.max(moq, effectiveQty - 1))}
            style={[styles.stepBtn, { borderColor: theme.border }]}
          >
            <Minus size={16} color={theme.text} />
          </Pressable>
          <Text style={{ fontSize: 15, fontWeight: "800", color: theme.text, minWidth: 26, textAlign: "center" }}>
            {effectiveQty}
          </Text>
          <Pressable
            onPress={() => setQty(effectiveQty + 1)}
            style={[styles.stepBtn, { borderColor: theme.border }]}
          >
            <Plus size={16} color={theme.text} />
          </Pressable>
        </View>

        <Pressable
          disabled={!product.inStock}
          onPress={handleAdd}
          style={[
            styles.addBtn,
            {
              backgroundColor: isApprovedDealer ? theme.wholesale : theme.brand,
              opacity: product.inStock ? 1 : 0.5,
            },
          ]}
        >
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
            {product.inStock
              ? `Add • ${formatINR(unitPrice * effectiveQty)}`
              : "Out of Stock"}
          </Text>
        </Pressable>
      </View>

      <ImageLightbox
        visible={lightboxOpen}
        imageUrl={product.imageUrl}
        title={product.name}
        onClose={() => setLightboxOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingBottom: 24 },
  imageWrap: {
    height: 290,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  image: { width: "100%", height: "100%" },
  zoomHint: {
    position: "absolute",
    bottom: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(15,23,42,0.75)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  body: { padding: 18, gap: 12 },
  sku: { fontSize: 11, fontWeight: "700", letterSpacing: 0.4 },
  name: { fontSize: 21, fontWeight: "800", lineHeight: 26 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  price: { fontSize: 24, fontWeight: "900" },
  mrp: { fontSize: 15, textDecorationLine: "line-through" },
  dealerTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  desc: { fontSize: 14, lineHeight: 21 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  sectionTitle: { fontSize: 14, fontWeight: "800", marginBottom: 2 },
  specRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderTopWidth: 1,
  },
  qtyWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
});
