import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

export default function RegisterDealerScreen() {
  const router = useRouter();
  const { registerDealer } = useAuth();
  const { theme } = useTheme();

  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [city, setCity] = useState("Chennai");
  const [volume, setVolume] = useState("25-50 units/month");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+91");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !businessName.trim() || !businessAddress.trim() || !email.trim() || password.length < 6) {
      Alert.alert("Missing fields", "Please fill in all required business and login fields.");
      return;
    }

    setBusy(true);
    try {
      const cleanGst = gstNumber.trim();
      const cleanVolume = volume.trim();
      await registerDealer({
        name,
        email,
        phone,
        password,
        dealerProfile: {
          businessName: businessName.trim(),
          businessAddress: businessAddress.trim(),
          city: city.trim(),
          ...(cleanGst ? { gstNumber: cleanGst } : {}),
          ...(cleanVolume ? { expectedMonthlyVolume: cleanVolume } : {}),
        },
      });
      router.replace("/(dealer)/pending");
    } catch (err) {
      Alert.alert(
        "Application failed",
        err instanceof Error ? err.message : "Could not submit dealer application."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: theme.text }]}>Apply as Califnco Dealer</Text>
        <Text style={[styles.sub, { color: theme.textMuted }]}>
          Your account starts in Pending status. Once approved in the Admin Panel, wholesale prices unlock instantly.
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {[
            { label: "Contact Person *", value: name, onChange: setName, placeholder: "Priya Traders" },
            { label: "Business Name *", value: businessName, onChange: setBusinessName, placeholder: "Priya Water Traders Pvt Ltd" },
            { label: "GST Number (optional)", value: gstNumber, onChange: setGstNumber, placeholder: "33AABCP1234A1Z5" },
            { label: "Business Address *", value: businessAddress, onChange: setBusinessAddress, placeholder: "88 Mount Road, Guindy" },
            { label: "City *", value: city, onChange: setCity, placeholder: "Chennai" },
            { label: "Expected Monthly Volume", value: volume, onChange: setVolume, placeholder: "25-50 units/month" },
            { label: "Email *", value: email, onChange: setEmail, placeholder: "dealer@business.com", keyboard: "email-address" as const },
            { label: "Phone *", value: phone, onChange: setPhone, placeholder: "+919876543212", keyboard: "phone-pad" as const },
            { label: "Password *", value: password, onChange: setPassword, placeholder: "Min 6 characters", secure: true },
          ].map((f) => (
            <View key={f.label}>
              <Text style={[styles.label, { color: theme.text }]}>{f.label}</Text>
              <TextInput
                value={f.value}
                onChangeText={f.onChange}
                placeholder={f.placeholder}
                placeholderTextColor={theme.textMuted}
                keyboardType={f.keyboard}
                secureTextEntry={f.secure}
                autoCapitalize={f.keyboard === "email-address" ? "none" : "words"}
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              />
            </View>
          ))}

          <Pressable
            disabled={busy}
            onPress={handleSubmit}
            style={[styles.btn, { backgroundColor: theme.wholesale, opacity: busy ? 0.65 : 1 }]}
          >
            {busy ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.btnText}>Submit Dealer Application</Text>
            )}
          </Pressable>
        </View>

        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={[styles.backText, { color: theme.wholesale }]}>← Back to Login</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 22, paddingTop: 56, paddingBottom: 36 },
  title: { fontSize: 24, fontWeight: "800" },
  sub: { fontSize: 13, marginTop: 4, marginBottom: 18, lineHeight: 18 },
  card: { borderRadius: 20, borderWidth: 1, padding: 20 },
  label: { fontSize: 12, fontWeight: "700", marginTop: 10, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  btn: { marginTop: 20, borderRadius: 13, paddingVertical: 13, alignItems: "center" },
  btnText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  backBtn: { marginTop: 18, alignItems: "center" },
  backText: { fontSize: 13, fontWeight: "700" },
});
