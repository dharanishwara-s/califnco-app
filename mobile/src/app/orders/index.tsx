import React from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "@/contexts/ThemeContext";
import { useMyOrders } from "@/hooks/useOrders";
import { StatusPill } from "@/components/StatusPill";
import { formatDateTime, formatINR } from "@/lib/format";

export default function OrdersHistoryScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { orders } = useMyOrders();

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.list}
      data={orders}
      keyExtractor={(o) => o.orderId}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push(`/orders/${item.orderId}`)}
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.top}>
            <Text style={{ fontWeight: "800", color: theme.brand, fontSize: 13 }}>
              {item.orderId}
            </Text>
            <StatusPill status={item.status} />
          </View>
          <Text style={{ color: theme.text, fontWeight: "700", fontSize: 15 }}>
            {formatINR(item.totalAmount)} •{" "}
            {item.items.reduce((s, i) => s + i.quantity, 0)} items
          </Text>
          <Text style={{ color: theme.textMuted, fontSize: 11 }}>
            {formatDateTime(item.createdAt)} • {item.paymentStatus.toUpperCase()}
          </Text>
        </Pressable>
      )}
      ListEmptyComponent={
        <Text style={{ textAlign: "center", marginTop: 48, color: theme.textMuted }}>
          No orders yet.
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
