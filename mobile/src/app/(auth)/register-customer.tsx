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

export default function RegisterCustomerScreen() {
  const router = useRouter();
  const { registerCustomer } = useAuth();
  const { theme } = useTheme();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+91");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      Alert.alert("Check details", "Fill all fields (password min 6 characters).");
      return;
    }
    setBusy(true);
    try {
      await registerCustomer({ name, email, phone, password });
      router.replace("/(customer)/home");
    } catch (err) {
      Alert.alert(
        "Registration failed",
        err instanceof Error ? err.message : "Could not create account."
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
        <Text style={[styles.title, { color: theme.text }]}>Create Customer Account</Text>
        <Text style={[styles.sub, { color: theme.textMuted }]}>
          Order water purifiers, track deliveries, and book doorstep service.
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {[
            { label: "Full Name", value: name, onChange: setName, placeholder: "Arjun Krishnan" },
            {
              label: "Email",
              value: email,
              onChange: setEmail,
              placeholder: "you@example.com",
              keyboard: "email-address" as const,
            },
            {
              label: "Mobile Number (for SMS alerts)",
              value: phone,
              onChange: setPhone,
              placeholder: "+919876543210",
              keyboard: "phone-pad" as const,
            },
            {
              label: "Password",
              value: password,
              onChange: setPassword,
              placeholder: "Min 6 characters",
              secure: true,
            },
          ].map((field) => (
            <View key={field.label}>
              <Text style={[styles.label, { color: theme.text }]}>{field.label}</Text>
              <TextInput
                value={field.value}
                onChangeText={field.onChange}
                placeholder={field.placeholder}
                placeholderTextColor={theme.textMuted}
                keyboardType={field.keyboard}
                secureTextEntry={field.secure}
                autoCapitalize={field.keyboard === "email-address" ? "none" : "words"}
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              />
            </View>
          ))}

          <Pressable
            disabled={busy}
            onPress={handleSubmit}
            style={[styles.btn, { backgroundColor: theme.brand, opacity: busy ? 0.65 : 1 }]}
          >
            {busy ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.btnText}>Create Account</Text>
            )}
          </Pressable>
        </View>

        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={[styles.backText, { color: theme.brand }]}>← Back to Login</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: "center", padding: 22 },
  title: { fontSize: 24, fontWeight: "800" },
  sub: { fontSize: 13, marginTop: 4, marginBottom: 18 },
  card: { borderRadius: 20, borderWidth: 1, padding: 20 },
  label: { fontSize: 12, fontWeight: "700", marginTop: 10, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  btn: { marginTop: 20, borderRadius: 13, paddingVertical: 13, alignItems: "center" },
  btnText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  backBtn: { marginTop: 18, alignItems: "center" },
  backText: { fontSize: 13, fontWeight: "700" },
});
