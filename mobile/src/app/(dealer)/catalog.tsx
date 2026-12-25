import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Search, Store } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useProducts } from "@/hooks/useProducts";
import { ProductCard } from "@/components/ProductCard";
import type { ProductCategory } from "@/types";

const CATEGORIES: ("all" | ProductCategory)[] = [
  "all",
  "purifiers",
  "dispensers",
  "pumps",
  "filters",
  "spares",
];

export default function DealerCatalogScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const { setItemQuantity, items } = useCart();
  const { theme } = useTheme();
  const { products, loading } = useProducts();

  const [category, setCategory] = useState<"all" | ProductCategory>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
  }, [products, category, search]);

  const quickAddMoq = async (productId: string, moq = 5) => {
    const cur = items.find((i) => i.productId === productId)?.quantity || 0;
    const next = cur === 0 ? moq : cur + moq;
    await setItemQuantity(productId, next);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={[styles.banner, { backgroundColor: theme.wholesale }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eyebrow}>VERIFIED WHOLESALE DEALER</Text>
                <Text style={styles.bannerTitle}>
                  {profile?.dealerProfile?.businessName || profile?.name}
                </Text>
                <Text style={styles.bannerSub}>
                  Special bulk prices & tiered volume discounts active. Tap + to add MOQ units.
                </Text>
              </View>
              <Store size={38} color="rgba(255,255,255,0.9)" />
            </View>

            <View
              style={[
                styles.searchBar,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Search size={16} color={theme.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search SKU or wholesale item…"
                placeholderTextColor={theme.textMuted}
                style={[styles.searchInput, { color: theme.text }]}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {CATEGORIES.map((c) => {
                const active = category === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.wholesale : theme.surface,
                        borderColor: active ? theme.wholesale : theme.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: active ? "#fff" : theme.textMuted }}>
                      {c.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            dealerMode
            onPress={() => router.push(`/product/${item.id}`)}
            onQuickAdd={() => quickAddMoq(item.id, item.minOrderQty || 5)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={{ marginTop: 40 }} color={theme.wholesale} />
          ) : (
            <Text style={{ textAlign: "center", marginTop: 40, color: theme.textMuted }}>
              No wholesale products found.
            </Text>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: { padding: 16, gap: 12, paddingBottom: 28 },
  row: { gap: 12 },
  headerWrap: { gap: 12, marginBottom: 4 },
  banner: {
    borderRadius: 20,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  eyebrow: { color: "rgba(255,255,255,0.8)", fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  bannerTitle: { color: "#fff", fontSize: 18, fontWeight: "800", marginTop: 4 },
  bannerSub: { color: "rgba(255,255,255,0.9)", fontSize: 12, marginTop: 4, lineHeight: 16 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chips: { gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7 },
});
