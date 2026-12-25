import React, { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import firestore from "@react-native-firebase/firestore";
import { Bell } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { formatDateTime } from "@/lib/format";
import type { AppNotification } from "@/types";

export default function NotificationsScreen() {
  const { firebaseUser } = useAuth();
  const { theme } = useTheme();
  const [items, setItems] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsub = firestore()
      .collection("notifications")
      .where("userId", "==", firebaseUser.uid)
      .orderBy("createdAt", "desc")
      .onSnapshot((snap) => {
        setItems(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AppNotification, "id">),
          }))
        );
      });
    return () => unsub();
  }, [firebaseUser]);

  const markRead = async (id: string) => {
    await firestore().collection("notifications").doc(id).update({
      read: true,
      readAt: firestore.FieldValue.serverTimestamp(),
    });
  };

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.list}
      data={items}
      keyExtractor={(n) => n.id}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => !item.read && markRead(item.id)}
          style={[
            styles.card,
            {
              backgroundColor: item.read ? theme.surface : theme.brandSoft,
              borderColor: item.read ? theme.border : theme.brand,
            },
          ]}
        >
          <Text style={{ fontWeight: "800", color: theme.text, fontSize: 14 }}>
            {item.title}
          </Text>
          <Text style={{ color: theme.textMuted, fontSize: 12, lineHeight: 18 }}>
            {item.body}
          </Text>
          <Text style={{ color: theme.textMuted, fontSize: 10 }}>
            {formatDateTime(item.createdAt)} {item.read ? "• Read" : "• Tap to mark read"}
          </Text>
        </Pressable>
      )}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Bell size={38} color={theme.textMuted} />
          <Text style={{ color: theme.textMuted }}>No notifications yet.</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 5 },
  empty: { alignItems: "center", paddingTop: 64, gap: 10 },
});
