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
import { Bell, Droplets, Moon, Search, Sun } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useProducts } from "@/hooks/useProducts";
import { ProductCard } from "@/components/ProductCard";
import type { ProductCategory } from "@/types";

const CATEGORIES: { key: "all" | ProductCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "purifiers", label: "Purifiers" },
  { key: "dispensers", label: "Dispensers" },
  { key: "pumps", label: "Pumps" },
  { key: "filters", label: "Filters" },
  { key: "spares", label: "Spares" },
];

export default function CustomerHomeScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const { setItemQuantity, items } = useCart();
  const { theme, isDark, toggleTheme } = useTheme();
  const { products, loading } = useProducts();

  const [category, setCategory] = useState<"all" | ProductCategory>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, category, search]);

  const quickAdd = async (productId: string) => {
    const existing = items.find((i) => i.productId === productId)?.quantity || 0;
    await setItemQuantity(productId, existing + 1);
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
            <View style={styles.topRow}>
              <View>
                <Text style={[styles.greet, { color: theme.textMuted }]}>
                  Hello, {profile?.name?.split(" ")[0] || "Customer"}
                </Text>
                <Text style={[styles.title, { color: theme.text }]}>
                  Califnco Pure Store
                </Text>
              </View>
              <View style={styles.iconActions}>
                <Pressable
                  onPress={toggleTheme}
                  style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
                >
                  {isDark ? (
                    <Sun size={18} color={theme.brand} />
                  ) : (
                    <Moon size={18} color={theme.text} />
                  )}
                </Pressable>
                <Pressable
                  onPress={() => router.push("/notifications")}
                  style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
                >
                  <Bell size={18} color={theme.text} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.hero, { backgroundColor: theme.brand }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>SAIDAPET • CHENNAI</Text>
                <Text style={styles.heroTitle}>Clean Water, Delivered Fast</Text>
                <Text style={styles.heroSub}>
                  {products.length || 52}+ genuine RO purifiers, dispensers, pumps, filters & spares.
                </Text>
              </View>
              <Droplets size={44} color="rgba(255,255,255,0.88)" />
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
                placeholder="Search purifiers, filters, pumps…"
                placeholderTextColor={theme.textMuted}
                style={[styles.searchInput, { color: theme.text }]}
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {CATEGORIES.map((c) => {
                const active = category === c.key;
                return (
                  <Pressable
                    key={c.key}
                    onPress={() => setCategory(c.key)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.brand : theme.surface,
                        borderColor: active ? theme.brand : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? "#ffffff" : theme.textMuted },
                      ]}
                    >
                      {c.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Showing {filtered.length} products
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() => router.push(`/product/${item.id}`)}
            onQuickAdd={() => quickAdd(item.id)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={{ marginTop: 40 }} color={theme.brand} />
          ) : (
            <Text style={[styles.empty, { color: theme.textMuted }]}>
              No matching products found.
            </Text>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 32, gap: 12 },
  row: { gap: 12 },
  headerWrap: { gap: 14, marginBottom: 4 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  greet: { fontSize: 12, fontWeight: "600" },
  title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  iconActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    borderRadius: 20,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  heroEyebrow: { color: "rgba(255,255,255,0.8)", fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  heroTitle: { color: "#ffffff", fontSize: 18, fontWeight: "800", marginTop: 4 },
  heroSub: { color: "rgba(255,255,255,0.9)", fontSize: 12, marginTop: 4, lineHeight: 17 },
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
  chipRow: { gap: 8, paddingVertical: 2 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipText: { fontSize: 12, fontWeight: "700" },
  sectionTitle: { fontSize: 14, fontWeight: "700" },
  empty: { textAlign: "center", marginTop: 40, fontSize: 14 },
});
