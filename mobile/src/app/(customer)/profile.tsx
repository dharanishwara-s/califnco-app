import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Bell, Gift, LogOut, Moon, Package, Share2 } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { apiRequest } from "@/lib/api";

export default function CustomerProfileScreen() {
  const router = useRouter();
  const { profile, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();
  const [referralInput, setReferralInput] = useState("");
  const [applying, setApplying] = useState(false);

  const handleShareReferral = async () => {
    if (!profile?.referralCode) return;
    await Share.share({
      message: `Use my Califnco referral code ${profile.referralCode} and earn 50 bonus points (₹50 off your water purifier order)!`,
    });
  };

  const handleApplyReferral = async () => {
    if (!referralInput.trim()) return;
    setApplying(true);
    try {
      const res = await apiRequest<{ message: string }>("/api/referral/apply", {
        body: { referralCode: referralInput.trim().toUpperCase() },
      });
      Alert.alert("Success!", res.message);
      setReferralInput("");
    } catch (err) {
      Alert.alert(
        "Referral error",
        err instanceof Error ? err.message : "Could not apply code."
      );
    } finally {
      setApplying(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>Profile</Text>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.name, { color: theme.text }]}>{profile?.name}</Text>
          <Text style={[styles.meta, { color: theme.textMuted }]}>{profile?.email}</Text>
          <Text style={[styles.meta, { color: theme.textMuted }]}>{profile?.phone}</Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.row}>
            <Gift size={18} color={theme.brand} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Referral Rewards ({profile?.referralPoints || 0} pts)
            </Text>
          </View>
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            Your code: <Text style={{ fontWeight: "800", color: theme.brand }}>{profile?.referralCode}</Text>
          </Text>
          <Pressable
            onPress={handleShareReferral}
            style={[styles.shareBtn, { backgroundColor: theme.brandSoft }]}
          >
            <Share2 size={14} color={theme.brand} />
            <Text style={{ color: theme.brand, fontWeight: "700", fontSize: 13 }}>
              Share Code (Earn ₹100)
            </Text>
          </Pressable>

          {!profile?.referredBy && (
            <View style={styles.refRow}>
              <TextInput
                value={referralInput}
                onChangeText={setReferralInput}
                autoCapitalize="characters"
                placeholder="Friend's code (CAL-XXXXX)"
                placeholderTextColor={theme.textMuted}
                style={[styles.refInput, { borderColor: theme.border, color: theme.text }]}
              />
              <Pressable
                disabled={applying}
                onPress={handleApplyReferral}
                style={[styles.applyBtn, { backgroundColor: theme.brand }]}
              >
                <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>
                  {applying ? "…" : "Apply"}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border, gap: 0, paddingVertical: 6 },
          ]}
        >
          <Pressable onPress={() => router.push("/orders")} style={styles.menuRow}>
            <Package size={18} color={theme.brand} />
            <Text style={[styles.menuLabel, { color: theme.text }]}>Order History</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/notifications")} style={styles.menuRow}>
            <Bell size={18} color={theme.brand} />
            <Text style={[styles.menuLabel, { color: theme.text }]}>Notifications</Text>
          </Pressable>
          <View style={styles.menuRow}>
            <Moon size={18} color={theme.brand} />
            <Text style={[styles.menuLabel, { color: theme.text, flex: 1 }]}>Dark Mode</Text>
            <Switch value={isDark} onValueChange={toggleTheme} />
          </View>
        </View>

        <Pressable
          onPress={async () => {
            await logout();
            router.replace("/(auth)/login");
          }}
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
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: "800" },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  name: { fontSize: 18, fontWeight: "800" },
  meta: { fontSize: 13 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  refRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  refInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13 },
  applyBtn: { borderRadius: 10, paddingHorizontal: 16, justifyContent: "center" },
  menuRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13 },
  menuLabel: { fontSize: 14, fontWeight: "600" },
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
