import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import firestore from "@react-native-firebase/firestore";
import { useTheme } from "@/contexts/ThemeContext";
import { StatusPill } from "@/components/StatusPill";
import { formatDateTime, formatINR } from "@/lib/format";
import type { Order } from "@/types";

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!id) return;
    const unsub = firestore()
      .collection("orders")
      .doc(id)
      .onSnapshot((snap) => {
        if (snap.exists) setOrder(snap.data() as Order);
      });
    return () => unsub();
  }, [id]);

  if (!order) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={theme.brand} />
      </View>
    );
  }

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
        <View style={styles.row}>
          <Text style={{ fontWeight: "900", fontSize: 16, color: theme.brand }}>
            {order.orderId}
          </Text>
          <StatusPill status={order.status} />
        </View>
        <Text style={{ color: theme.textMuted, fontSize: 12 }}>
          Placed {formatDateTime(order.createdAt)} • Type: {order.orderType.toUpperCase()}
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: 11 }}>
          Payment ID: {order.razorpayPaymentId || "Pending"}
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Text style={{ fontWeight: "800", color: theme.text }}>Items</Text>
        {order.items.map((item) => (
          <View key={item.productId} style={styles.row}>
            <Text style={{ color: theme.text, flex: 1, fontSize: 13 }} numberOfLines={1}>
              {item.quantity} × {item.name}
            </Text>
            <Text style={{ color: theme.text, fontWeight: "700", fontSize: 13 }}>
              {formatINR(item.lineTotal)}
            </Text>
          </View>
        ))}
        <View style={[styles.row, { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 8 }]}>
          <Text style={{ fontWeight: "800", color: theme.text }}>Total Paid</Text>
          <Text style={{ fontWeight: "900", color: theme.brand, fontSize: 16 }}>
            {formatINR(order.totalAmount)}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Text style={{ fontWeight: "800", color: theme.text }}>Live Timeline</Text>
        {(order.statusHistory || []).map((h, i) => (
          <View key={i} style={{ gap: 2, paddingVertical: 4 }}>
            <StatusPill status={h.status} />
            <Text style={{ color: theme.text, fontSize: 12 }}>{h.note}</Text>
            <Text style={{ color: theme.textMuted, fontSize: 11 }}>
              {formatDateTime(h.at)}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  card: { borderRadius: 16, borderWidth: 1, padding: 15, gap: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
});
