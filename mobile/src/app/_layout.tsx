import React, { useEffect, useRef } from "react";
import { Alert, Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import messaging from "@react-native-firebase/messaging";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";

const SplashModule = requireOptionalNativeModule<{
  preventAutoHideAsync?: () => Promise<boolean>;
  hideAsync?: () => Promise<void>;
  hide?: () => void;
}>("ExpoSplashScreen");

if (Platform.OS !== "web") {
  SplashModule?.preventAutoHideAsync?.().catch(() => undefined);
}

function RootNavigator() {
  const { theme, isDark } = useTheme();
  const { loading: authLoading } = useAuth();
  const splashHiddenRef = useRef(false);

  useEffect(() => {
    if (Platform.OS === "web" || splashHiddenRef.current) return;

    const hideSplash = async (reason: string) => {
      if (splashHiddenRef.current) return;
      splashHiddenRef.current = true;
      try {
        console.log(`[splash] hiding native splash (${reason})`);
        if (SplashModule?.hideAsync) {
          await SplashModule.hideAsync();
        } else {
          SplashModule?.hide?.();
        }
      } catch (err) {
        console.warn("[splash] hideAsync failed:", err);
      }
    };

    const fallbackTimer = setTimeout(() => {
      void hideSplash("fallback-timeout-2500ms");
    }, 2500);

    if (!authLoading) {
      clearTimeout(fallbackTimer);
      void hideSplash("auth-ready");
    }

    return () => clearTimeout(fallbackTimer);
  }, [authLoading]);

  useEffect(() => {
    if (Platform.OS === "web") return;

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
