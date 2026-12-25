import React, { useEffect } from "react";
import { Tabs, useRouter } from "expo-router";
import { Store, ShoppingCart, Package, User } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useCart } from "@/contexts/CartContext";

export default function DealerTabsLayout() {
  const router = useRouter();
  const { firebaseUser, loading } = useAuth();
  const { theme } = useTheme();
  const { items } = useCart();

  useEffect(() => {
    if (!loading && !firebaseUser) {
      router.replace("/(auth)/login");
    }
  }, [loading, firebaseUser, router]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.wholesale,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="catalog"
        options={{
          title: "Wholesale",
          tabBarIcon: ({ color, size }) => <Store size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="bulk-cart"
        options={{
          title: "Bulk Cart",
          tabBarBadge: items.length > 0 ? items.length : undefined,
          tabBarIcon: ({ color, size }) => <ShoppingCart size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: "Orders",
          tabBarIcon: ({ color, size }) => <Package size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Business",
          tabBarIcon: ({ color, size }) => <User size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen name="pending" options={{ href: null }} />
    </Tabs>
  );
}
