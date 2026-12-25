import React from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Plus, Wrench } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/contexts/ThemeContext";
import { useMyServiceBookings } from "@/hooks/useServiceBookings";
import { StatusPill } from "@/components/StatusPill";

export default function CustomerServiceScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { bookings } = useMyServiceBookings();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>Service Desk</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            Installation, filter change, repair, AMC & TDS checks
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/service/new")}
          style={[styles.newBtn, { backgroundColor: theme.brand }]}
        >
          <Plus size={16} color="#fff" />
          <Text style={styles.newBtnText}>Book</Text>
        </Pressable>
      </View>

      <FlatList
        data={bookings}
        keyExtractor={(b) => b.bookingId}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.cardTop}>
              <Text style={[styles.ticketId, { color: theme.brand }]}>
                {item.bookingId}
              </Text>
              <StatusPill status={item.status} />
            </View>
            <Text style={[styles.type, { color: theme.text }]}>
              {item.serviceType.replace(/_/g, " ").toUpperCase()} • {item.productName}
            </Text>
            <Text style={[styles.desc, { color: theme.textMuted }]} numberOfLines={2}>
              {item.issueDescription}
            </Text>
            <Text style={[styles.meta, { color: theme.textMuted }]}>
              Preferred: {item.preferredDate} ({item.preferredSlot})
            </Text>
            {item.assignedTechnician && (
              <Text style={[styles.tech, { color: theme.success }]}>
                Technician: {item.assignedTechnician}
              </Text>
            )}
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Wrench size={38} color={theme.textMuted} />
            <Text style={{ color: theme.textMuted, textAlign: "center" }}>
              No service requests yet. Tap Book to schedule a technician visit.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  title: { fontSize: 22, fontWeight: "800" },
  sub: { fontSize: 12, marginTop: 2 },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
  },
  newBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  list: { padding: 16, gap: 12, paddingTop: 4 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ticketId: { fontSize: 12, fontWeight: "800" },
  type: { fontSize: 13, fontWeight: "700" },
  desc: { fontSize: 12 },
  meta: { fontSize: 11 },
  tech: { fontSize: 12, fontWeight: "700" },
  empty: { alignItems: "center", paddingTop: 64, gap: 10, paddingHorizontal: 28 },
});
