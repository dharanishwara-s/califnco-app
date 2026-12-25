import React, { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCart } from "@/contexts/CartContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useProducts } from "@/hooks/useProducts";
import { ProductCard } from "@/components/ProductCard";
import type { ProductCategory } from "@/types";

const CATS: ("all" | ProductCategory)[] = [
  "all",
  "purifiers",
  "dispensers",
  "pumps",
  "filters",
  "spares",
];

export default function CustomerCatalogScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { products } = useProducts();
  const { items, setItemQuantity } = useCart();

  const [category, setCategory] = useState<"all" | ProductCategory>("all");
  const [sort, setSort] = useState<"sku" | "price_asc" | "price_desc">("sku");

  const list = useMemo(() => {
    const base =
      category === "all"
        ? [...products]
        : products.filter((p) => p.category === category);
    if (sort === "price_asc") base.sort((a, b) => a.retailPrice - b.retailPrice);
    if (sort === "price_desc") base.sort((a, b) => b.retailPrice - a.retailPrice);
    return base;
  }, [products, category, sort]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>All Categories</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CATS.map((c) => {
            const active = category === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.brand : theme.surface,
                    borderColor: active ? theme.brand : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#fff" : theme.textMuted }}>
                  {c.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.sortRow}>
          {[
            { k: "sku" as const, l: "Featured" },
            { k: "price_asc" as const, l: "Price ↑" },
            { k: "price_desc" as const, l: "Price ↓" },
          ].map((s) => (
            <Pressable
              key={s.k}
              onPress={() => setSort(s.k)}
              style={[
                styles.sortBtn,
                {
                  borderColor: sort === s.k ? theme.brand : theme.border,
                  backgroundColor: sort === s.k ? theme.brandSoft : theme.surface,
                },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: sort === s.k ? theme.brand : theme.textMuted }}>
                {s.l}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() => router.push(`/product/${item.id}`)}
            onQuickAdd={() => {
              const cur = items.find((i) => i.productId === item.id)?.quantity || 0;
              setItemQuantity(item.id, cur + 1);
            }}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { padding: 16, paddingBottom: 8, gap: 10 },
  title: { fontSize: 22, fontWeight: "800" },
  chips: { gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  sortRow: { flexDirection: "row", gap: 8 },
  sortBtn: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  content: { padding: 16, paddingTop: 6, gap: 12, paddingBottom: 28 },
  row: { gap: 12 },
});
