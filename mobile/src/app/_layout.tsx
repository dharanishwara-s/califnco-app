import React, { useEffect } from "react";
import { Alert } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import messaging from "@react-native-firebase/messaging";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";

function RootNavigator() {
  const { theme, isDark } = useTheme();

  useEffect(() => {
    const unsub = messaging().onMessage(async (remoteMessage) => {
      const title = remoteMessage.notification?.title || "Califnco Update";
      const body = remoteMessage.notification?.body || "";
      if (body) Alert.alert(title, body);
    });
    return () => unsub();
  }, []);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(customer)" />
        <Stack.Screen name="(dealer)" />
        <Stack.Screen
          name="product/[id]"
          options={{ headerShown: true, title: "Product Details" }}
        />
        <Stack.Screen
          name="checkout/address"
          options={{ headerShown: true, title: "Delivery Location" }}
        />
        <Stack.Screen
          name="checkout/summary"
          options={{ headerShown: true, title: "Checkout & Payment" }}
        />
        <Stack.Screen
          name="checkout/success"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="orders/index"
          options={{ headerShown: true, title: "Order History" }}
        />
        <Stack.Screen
          name="orders/[id]"
          options={{ headerShown: true, title: "Order Details" }}
        />
        <Stack.Screen
          name="service/new"
          options={{ headerShown: true, title: "Book Service" }}
        />
        <Stack.Screen
          name="notifications"
          options={{ headerShown: true, title: "Notifications" }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <RootNavigator />
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
