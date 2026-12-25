import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/contexts/ThemeContext";

export function StatusPill({ status }: { status: string }) {
  const { theme } = useTheme();
  const label = status.replace(/_/g, " ").toUpperCase();

  let bg = theme.surfaceMuted;
  let color = theme.textMuted;

  if (["paid", "delivered", "approved", "completed"].includes(status)) {
    bg = theme.successSoft;
    color = theme.success;
  } else if (["confirmed", "scheduled", "packed", "in_progress"].includes(status)) {
    bg = theme.brandSoft;
    color = theme.brand;
  } else if (["pending", "pending_payment", "requested", "shipped"].includes(status)) {
    bg = theme.warningSoft;
    color = theme.warning;
  } else if (["cancelled", "failed", "rejected"].includes(status)) {
    bg = theme.dangerSoft;
    color = theme.danger;
  } else if (status === "bulk") {
    bg = theme.wholesaleSoft;
    color = theme.wholesale;
  }

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  text: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
