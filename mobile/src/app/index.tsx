import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Droplets } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

export default function IndexGate() {
  const router = useRouter();
  const { firebaseUser, profile, loading } = useAuth();
  const { theme } = useTheme();

  useEffect(() => {
    if (loading) return;
    if (!firebaseUser) {
      router.replace("/(auth)/login");
      return;
    }
    if (!profile) {
      console.warn(
        "[index] Signed-in user has no loaded Firestore profile; routing to login"
      );
      router.replace("/(auth)/login");
      return;
    }

    if (profile.role === "dealer") {
      if (profile.dealerStatus === "approved") {
        router.replace("/(dealer)/catalog");
      } else {
        router.replace("/(dealer)/pending");
      }
      return;
    }

    router.replace("/(customer)/home");
  }, [loading, firebaseUser, profile, router]);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.logo, { backgroundColor: theme.brand }]}>
        <Droplets size={36} color="#ffffff" />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>Califnco</Text>
      <ActivityIndicator style={{ marginTop: 18 }} color={theme.brand} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center" },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { marginTop: 12, fontSize: 22, fontWeight: "800" },
});
