import React, { useEffect, useState } from "react";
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
import { Link, useRouter } from "expo-router";
import { Droplets, ShieldCheck, Store } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

export default function LoginScreen() {
  const router = useRouter();
  const { login, firebaseUser, profile, loading } = useAuth();
  const { theme } = useTheme();

  const [mode, setMode] = useState<"customer" | "dealer">("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Wait for Firebase and the Firestore profile before entering IndexGate.
    // This avoids navigating to `/` while the dealer profile is still null.
    if (!loading && firebaseUser && profile) {
      router.replace("/");
    }
  }, [loading, firebaseUser, profile, router]);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Enter your email and password.");
      return;
    }
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Login failed.";
      Alert.alert("Sign in failed", msg.replace("auth/", ""));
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
        <View style={styles.brandRow}>
          <View style={[styles.logo, { backgroundColor: mode === "dealer" ? theme.wholesale : theme.brand }]}>
            <Droplets size={30} color="#ffffff" />
          </View>
          <View>
            <Text style={[styles.brandName, { color: theme.text }]}>Califnco</Text>
            <Text style={[styles.brandSub, { color: theme.textMuted }]}>
              Pure Water • Smart Service
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.toggleWrap,
            { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
          ]}
        >
          <Pressable
            onPress={() => setMode("customer")}
            style={[
              styles.toggleBtn,
              mode === "customer" && { backgroundColor: theme.surface },
            ]}
          >
            <ShieldCheck
              size={15}
              color={mode === "customer" ? theme.brand : theme.textMuted}
            />
            <Text
              style={[
                styles.toggleText,
                { color: mode === "customer" ? theme.text : theme.textMuted },
              ]}
            >
              Customer
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode("dealer")}
            style={[
              styles.toggleBtn,
              mode === "dealer" && { backgroundColor: theme.surface },
            ]}
          >
            <Store
              size={15}
              color={mode === "dealer" ? theme.wholesale : theme.textMuted}
            />
            <Text
              style={[
                styles.toggleText,
                { color: mode === "dealer" ? theme.text : theme.textMuted },
              ]}
            >
              Dealer
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.heading, { color: theme.text }]}>
            {mode === "dealer" ? "Dealer Portal Sign In" : "Welcome Back"}
          </Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            {mode === "dealer"
              ? "Log in with your approved Email/Password to unlock wholesale pricing and bulk orders."
              : "Browse 50+ purifiers, dispensers, pumps, filters & spares."}
          </Text>

          <Text style={[styles.label, { color: theme.text }]}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder={mode === "dealer" ? "dealer@business.com" : "you@example.com"}
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { borderColor: theme.border, color: theme.text },
            ]}
          />

          <Text style={[styles.label, { color: theme.text }]}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { borderColor: theme.border, color: theme.text },
            ]}
          />

          <Pressable
            disabled={busy}
            onPress={handleLogin}
            style={[
              styles.primaryBtn,
              {
                backgroundColor: mode === "dealer" ? theme.wholesale : theme.brand,
                opacity: busy ? 0.65 : 1,
              },
            ]}
          >
            {busy ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {mode === "dealer" ? "Sign In as Dealer" : "Sign In"}
              </Text>
            )}
          </Pressable>
        </View>

        <View style={styles.links}>
          <Link href="/(auth)/register-customer" asChild>
            <Pressable>
              <Text style={[styles.linkText, { color: theme.brand }]}>
                New customer? Create an account
              </Text>
            </Pressable>
          </Link>
          <Link href="/(auth)/register-dealer" asChild>
            <Pressable>
              <Text style={[styles.linkText, { color: theme.wholesale }]}>
                Apply as a Wholesale Dealer →
              </Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: "center", padding: 22, gap: 20 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: { fontSize: 24, fontWeight: "800", letterSpacing: -0.3 },
  brandSub: { fontSize: 13 },
  toggleWrap: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  toggleText: { fontSize: 13, fontWeight: "700" },
  card: { borderRadius: 20, borderWidth: 1, padding: 20 },
  heading: { fontSize: 20, fontWeight: "800" },
  sub: { fontSize: 13, marginTop: 4, marginBottom: 16, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: "700", marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  primaryBtn: {
    marginTop: 20,
    borderRadius: 13,
    paddingVertical: 13,
    alignItems: "center",
  },
  primaryBtnText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  links: { alignItems: "center", gap: 12 },
  linkText: { fontSize: 13, fontWeight: "700" },
});
