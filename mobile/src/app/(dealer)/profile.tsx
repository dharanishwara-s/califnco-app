import React from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Bell, LogOut, Moon } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

export default function DealerProfileScreen() {
  const router = useRouter();
  const { firebaseUser, profile, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();

  const businessTitle =
    profile?.dealerProfile?.businessName ||
    profile?.name ||
    firebaseUser?.displayName ||
    "Dealer Account";
  const displayEmail = profile?.email || firebaseUser?.email || "";
  const displayPhone = profile?.phone || "";
  const addressParts = [
    profile?.dealerProfile?.businessAddress,
    profile?.dealerProfile?.city,
  ].filter(Boolean);

  const handleSignOut = async () => {
    try {
      await logout();
    } catch (err) {
      console.log("[SIGNOUT] Dealer profile signOut error:", err);
    } finally {
      router.replace("/(auth)/login");
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>Dealer Account</Text>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={{ fontSize: 18, fontWeight: "800", color: theme.text }}>
            {businessTitle}
          </Text>
          {Boolean(displayEmail) && (
            <Text style={{ fontSize: 13, color: theme.textMuted }}>{displayEmail}</Text>
          )}
          {Boolean(displayPhone) && (
            <Text style={{ fontSize: 13, color: theme.textMuted }}>{displayPhone}</Text>
          )}
          {Boolean(profile?.dealerProfile?.gstNumber) && (
            <Text style={{ fontSize: 12, color: theme.wholesale, fontWeight: "700" }}>
              GST: {profile?.dealerProfile?.gstNumber}
            </Text>
          )}
          {addressParts.length > 0 && (
            <Text style={{ fontSize: 12, color: theme.textMuted }}>
              {addressParts.join(", ")}
            </Text>
          )}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border, paddingVertical: 6 },
          ]}
        >
          <Pressable onPress={() => router.push("/notifications")} style={styles.row}>
            <Bell size={18} color={theme.wholesale} />
            <Text style={{ color: theme.text, fontWeight: "600", fontSize: 14 }}>
              Notifications
            </Text>
          </Pressable>
          <View style={styles.row}>
            <Moon size={18} color={theme.wholesale} />
            <Text style={{ color: theme.text, fontWeight: "600", fontSize: 14, flex: 1 }}>
              Dark Mode
            </Text>
            <Switch value={isDark} onValueChange={toggleTheme} />
          </View>
        </View>

        <Pressable
          onPress={handleSignOut}
          style={[
            styles.logoutBtn,
            { borderColor: theme.danger, backgroundColor: theme.dangerSoft },
          ]}
        >
          <LogOut size={16} color={theme.danger} />
          <Text style={{ color: theme.danger, fontWeight: "700" }}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 14 },
  title: { fontSize: 22, fontWeight: "800" },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 13,
    borderWidth: 1,
  },
});
