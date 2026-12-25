import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { CheckCircle2 } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { formatINR } from "@/lib/format";

export default function CheckoutSuccessScreen() {
  const router = useRouter();
  const { orderId, total, paymentId } = useLocalSearchParams<{
    orderId: string;
    total: string;
    paymentId: string;
  }>();
  const { isApprovedDealer } = useAuth();
  const { theme } = useTheme();

  const scale = useSharedValue(0.3);
  useEffect(() => {
    scale.value = withSpring(1, { damping: 10, stiffness: 120 });
  }, [scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <Animated.View style={[styles.iconWrap, { backgroundColor: theme.successSoft }, iconStyle]}>
        <CheckCircle2 size={56} color={theme.success} />
      </Animated.View>

      <Text style={[styles.title, { color: theme.text }]}>Payment Successful!</Text>
      <Text style={[styles.sub, { color: theme.textMuted }]}>
        Your order is confirmed and synced live to the Califnco Admin Panel and Firestore.
      </Text>

      <View
        style={[
          styles.idCard,
          { backgroundColor: theme.surface, borderColor: theme.brand },
        ]}
      >
        <Text style={{ fontSize: 11, fontWeight: "700", color: theme.textMuted, letterSpacing: 1 }}>
          FIRESTORE ORDER ID
        </Text>
        <Text style={[styles.orderId, { color: theme.brand }]}>{orderId}</Text>
        <Text style={{ fontSize: 14, fontWeight: "700", color: theme.text }}>
          Paid: {formatINR(Number(total || 0))}
        </Text>
        {paymentId ? (
          <Text style={{ fontSize: 11, color: theme.textMuted }}>
            Razorpay ID: {paymentId}
          </Text>
        ) : null}
      </View>

      <Pressable
        onPress={() => router.replace(`/orders/${orderId}`)}
        style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
      >
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
          Track Order Live
        </Text>
      </Pressable>

      <Pressable
        onPress={() =>
          router.replace(isApprovedDealer ? "/(dealer)/catalog" : "/(customer)/home")
        }
        style={[styles.secondaryBtn, { borderColor: theme.border }]}
      >
        <Text style={{ color: theme.text, fontWeight: "700" }}>Back to Store</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 14,
  },
  iconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 25, fontWeight: "900" },
  sub: { fontSize: 13, textAlign: "center", lineHeight: 19 },
  idCard: {
    width: "100%",
    borderRadius: 18,
    borderWidth: 2,
    padding: 18,
    alignItems: "center",
    gap: 6,
    marginVertical: 6,
  },
  orderId: { fontSize: 20, fontWeight: "900", letterSpacing: 0.6 },
  primaryBtn: {
    width: "100%",
    borderRadius: 13,
    paddingVertical: 14,
    alignItems: "center",
  },
  secondaryBtn: {
    width: "100%",
    borderRadius: 13,
    paddingVertical: 13,
    alignItems: "center",
    borderWidth: 1,
  },
});
