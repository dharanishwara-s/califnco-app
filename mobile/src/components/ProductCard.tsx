import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Droplets, Plus, Star } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { formatINR } from "@/lib/format";
import type { Product } from "@/types";

interface ProductCardProps {
  product: Product;
  dealerMode?: boolean;
  onPress: () => void;
  onQuickAdd?: () => void;
}

export function ProductCard({
  product,
  dealerMode = false,
  onPress,
  onQuickAdd,
}: ProductCardProps) {
  const { theme } = useTheme();
  const displayPrice =
    dealerMode && product.wholesalePrice
      ? product.wholesalePrice
      : product.retailPrice;
  const strikePrice = dealerMode ? product.retailPrice : product.mrp;
  const discountPct =
    strikePrice > displayPrice
      ? Math.round(((strikePrice - displayPrice) / strikePrice) * 100)
      : 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      <View style={[styles.imageWrap, { backgroundColor: theme.surfaceMuted }]}>
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.placeholder}>
            <Droplets size={32} color={theme.brand} />
          </View>
        )}
        {discountPct > 0 && (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: dealerMode ? theme.wholesale : theme.brand,
              },
            ]}
          >
            <Text style={styles.badgeText}>
              {dealerMode ? `WHOLESALE -${discountPct}%` : `${discountPct}% OFF`}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={[styles.category, { color: theme.textMuted }]} numberOfLines={1}>
          {product.category.toUpperCase()}
          {dealerMode && product.minOrderQty ? ` • MOQ ${product.minOrderQty}` : ""}
        </Text>
        <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
          {product.name}
        </Text>

        <View style={styles.ratingRow}>
          <Star size={12} color="#f59e0b" fill="#f59e0b" />
          <Text style={[styles.ratingText, { color: theme.textMuted }]}>
            {product.rating.toFixed(1)} ({product.reviewCount})
          </Text>
        </View>

        <View style={styles.footer}>
          <View>
            <Text
              style={[
                styles.price,
                { color: dealerMode ? theme.wholesale : theme.text },
              ]}
            >
              {formatINR(displayPrice)}
            </Text>
            {strikePrice > displayPrice && (
              <Text style={[styles.strike, { color: theme.textMuted }]}>
                {formatINR(strikePrice)}
              </Text>
            )}
          </View>

          {onQuickAdd && product.inStock && (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onQuickAdd();
              }}
              style={[
                styles.addBtn,
                { backgroundColor: dealerMode ? theme.wholesale : theme.brand },
              ]}
              hitSlop={6}
            >
              <Plus size={16} color="#ffffff" />
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  imageWrap: {
    height: 138,
    width: "100%",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  body: {
    padding: 10,
    gap: 4,
  },
  category: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  name: {
    fontSize: 13,
    fontWeight: "600",
    minHeight: 34,
    lineHeight: 17,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontSize: 11,
  },
  footer: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  price: {
    fontSize: 15,
    fontWeight: "800",
  },
  strike: {
    fontSize: 11,
    textDecorationLine: "line-through",
  },
  addBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
});
