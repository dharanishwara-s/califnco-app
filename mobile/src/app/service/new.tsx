import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import firestore from "@react-native-firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useTheme } from "@/contexts/ThemeContext";
import { makeServiceBookingId } from "@/lib/format";
import type { ServiceSlot, ServiceType } from "@/types";

const SERVICE_TYPES: { key: ServiceType; label: string }[] = [
  { key: "installation", label: "Installation" },
  { key: "repair", label: "Repair" },
  { key: "filter_replacement", label: "Filter Change" },
  { key: "amc", label: "AMC Plan" },
  { key: "tds_check", label: "TDS Check" },
];

const SLOTS: { key: ServiceSlot; label: string }[] = [
  { key: "morning", label: "Morning (9–12)" },
  { key: "afternoon", label: "Afternoon (12–4)" },
  { key: "evening", label: "Evening (4–7)" },
];

export default function NewServiceBookingScreen() {
  const router = useRouter();
  const { firebaseUser, profile } = useAuth();
  const { selectedAddress } = useCart();
  const { theme } = useTheme();

  const [serviceType, setServiceType] = useState<ServiceType>("installation");
  const [productName, setProductName] = useState("Califnco RO Purifier");
  const [issue, setIssue] = useState("");
  const [date, setDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [slot, setSlot] = useState<ServiceSlot>("morning");
  const [addressLine, setAddressLine] = useState(
    selectedAddress?.line1 || profile?.addresses?.[0]?.line1 || ""
  );
  const [city, setCity] = useState(selectedAddress?.city || "Chennai");
  const [pincode, setPincode] = useState(selectedAddress?.pincode || "600015");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!firebaseUser || !profile) return;
    if (!productName.trim() || !issue.trim() || !addressLine.trim()) {
      Alert.alert("Missing details", "Please describe the issue and service address.");
      return;
    }

    setBusy(true);
    try {
      const bookingId = makeServiceBookingId();
      await firestore()
        .collection("serviceBookings")
        .doc(bookingId)
        .set({
          bookingId,
          userId: firebaseUser.uid,
          userName: profile.name,
          userEmail: profile.email,
          userPhone: profile.phone,
          serviceType,
          productId: null,
          productName: productName.trim(),
          issueDescription: issue.trim(),
          preferredDate: date.trim(),
          preferredSlot: slot,
          address: {
            label: "Service Address",
            line1: addressLine.trim(),
            city: city.trim(),
            state: "Tamil Nadu",
            pincode: pincode.trim(),
            lat: selectedAddress?.lat || 13.0213,
            lng: selectedAddress?.lng || 80.2231,
          },
          status: "requested",
          assignedTechnician: null,
          adminNotes: null,
          createdAt: firestore.FieldValue.serverTimestamp(),
          updatedAt: firestore.FieldValue.serverTimestamp(),
        });

      Alert.alert("Service Booked", `Ticket ${bookingId} sent to the Service Desk.`, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert(
        "Booking failed",
        err instanceof Error ? err.message : "Could not submit booking."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.label, { color: theme.text }]}>Service Type</Text>
      <View style={styles.chipWrap}>
        {SERVICE_TYPES.map((t) => {
          const active = serviceType === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setServiceType(t.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.brand : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: active ? "#fff" : theme.text }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.label, { color: theme.text }]}>Product / Model</Text>
        <TextInput
          value={productName}
          onChangeText={setProductName}
          style={[styles.input, { borderColor: theme.border, color: theme.text }]}
        />

        <Text style={[styles.label, { color: theme.text }]}>Describe Issue or Request *</Text>
        <TextInput
          value={issue}
          onChangeText={setIssue}
          multiline
          numberOfLines={3}
          placeholder="e.g. Low water output, need filter check…"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { borderColor: theme.border, color: theme.text, height: 84, textAlignVertical: "top" }]}
        />

        <Text style={[styles.label, { color: theme.text }]}>Preferred Date (YYYY-MM-DD)</Text>
        <TextInput
          value={date}
          onChangeText={setDate}
          style={[styles.input, { borderColor: theme.border, color: theme.text }]}
        />

        <Text style={[styles.label, { color: theme.text }]}>Preferred Slot</Text>
        <View style={styles.chipWrap}>
          {SLOTS.map((s) => {
            const active = slot === s.key;
            return (
              <Pressable
                key={s.key}
                onPress={() => setSlot(s.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.brandSoft : "transparent",
                    borderColor: active ? theme.brand : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: active ? theme.brand : theme.textMuted }}>
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: theme.text }]}>Service Address *</Text>
        <TextInput
          value={addressLine}
          onChangeText={setAddressLine}
          placeholder="Door no, Street, Area"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { borderColor: theme.border, color: theme.text }]}
        />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TextInput
            value={city}
            onChangeText={setCity}
            placeholder="City"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { flex: 1, borderColor: theme.border, color: theme.text }]}
          />
          <TextInput
            value={pincode}
            onChangeText={setPincode}
            keyboardType="number-pad"
            placeholder="Pincode"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { width: 110, borderColor: theme.border, color: theme.text }]}
          />
        </View>
      </View>

      <Pressable
        disabled={busy}
        onPress={handleSubmit}
        style={[styles.submitBtn, { backgroundColor: theme.brand, opacity: busy ? 0.65 : 1 }]}
      >
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>
            Confirm Service Request
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  label: { fontSize: 12, fontWeight: "700", marginTop: 6 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  card: { borderRadius: 16, borderWidth: 1, padding: 15, gap: 8 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  submitBtn: { borderRadius: 13, paddingVertical: 14, alignItems: "center" },
});
