import React from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/contexts/ThemeContext";
import { useMyOrders } from "@/hooks/useOrders";
import { StatusPill } from "@/components/StatusPill";
import { formatDateTime, formatINR } from "@/lib/format";

export default function DealerOrdersScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { orders } = useMyOrders();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Bulk Order History</Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(o) => o.orderId}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/orders/${item.orderId}`)}
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.top}>
              <Text style={{ fontWeight: "800", color: theme.wholesale, fontSize: 13 }}>
                {item.orderId}
              </Text>
              <StatusPill status={item.status} />
            </View>
            <Text style={{ color: theme.text, fontWeight: "700", fontSize: 15 }}>
              {formatINR(item.totalAmount)} •{" "}
              {item.items.reduce((s, i) => s + i.quantity, 0)} units
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 11 }}>
              {formatDateTime(item.createdAt)} • Payment: {item.paymentStatus.toUpperCase()}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={{ textAlign: "center", marginTop: 48, color: theme.textMuted }}>
            No bulk orders placed yet.
          </Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { padding: 16, paddingBottom: 8 },
  title: { fontSize: 22, fontWeight: "800" },
  list: { padding: 16, gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
