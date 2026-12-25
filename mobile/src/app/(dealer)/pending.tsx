import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Clock, LogOut, XCircle } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

export default function DealerPendingScreen() {
  const router = useRouter();
  const { profile, logout } = useAuth();
  const { theme } = useTheme();

  // Live redirect the instant Admin approves this dealer!
  useEffect(() => {
    if (profile?.role === "dealer" && profile?.dealerStatus === "approved") {
      router.replace("/(dealer)/catalog");
    }
  }, [profile, router]);

  const rejected = profile?.dealerStatus === "rejected";

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: rejected ? theme.dangerSoft : theme.warningSoft },
        ]}
      >
        {rejected ? (
          <XCircle size={40} color={theme.danger} />
        ) : (
          <Clock size={40} color={theme.warning} />
        )}
      </View>

      <Text style={[styles.title, { color: theme.text }]}>
        {rejected ? "Application Not Approved" : "Approval Pending"}
      </Text>
      <Text style={[styles.body, { color: theme.textMuted }]}>
        {rejected
          ? profile?.dealerRejectionReason ||
            "Your dealer application was rejected by the admin team."
          : `Thanks for registering ${
              profile?.dealerProfile?.businessName || profile?.name
            }. Once the Califnco Admin approves your account, this screen will unlock wholesale pricing automatically.`}
      </Text>

      <Pressable
        onPress={async () => {
          await logout();
          router.replace("/(auth)/login");
        }}
        style={[styles.btn, { borderColor: theme.border, backgroundColor: theme.surface }]}
      >
        <LogOut size={16} color={theme.text} />
        <Text style={{ color: theme.text, fontWeight: "700" }}>Sign Out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 14,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 22, fontWeight: "800", textAlign: "center" },
  body: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  btn: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
});
