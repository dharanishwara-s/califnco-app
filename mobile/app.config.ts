import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Califnco",
  slug: "califnco-app",
  version: "1.0.0",
  orientation: "portrait",
  scheme: "califnco",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  splash: {
    backgroundColor: "#0284c7",
    resizeMode: "contain",
  },
  android: {
    package: "com.dharanishwara.califnco",
    googleServicesFile: "../google-services.json",
    adaptiveIcon: {
      backgroundColor: "#0284c7",
    },
    permissions: [
      "ACCESS_COARSE_LOCATION",
      "ACCESS_FINE_LOCATION",
      "POST_NOTIFICATIONS",
      "INTERNET",
    ],
  },
  plugins: [
    "expo-router",
    "expo-asset",
    "@react-native-firebase/app",
    "@react-native-firebase/auth",
    "@react-native-firebase/messaging",
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Allow Califnco to detect your delivery location on the map.",
      },
    ],
    [
      "expo-build-properties",
      {
        android: {
          minSdkVersion: 24,
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiBaseUrl:
      process.env.EXPO_PUBLIC_API_BASE_URL ||
      "https://califnco-app-inky.vercel.app",
    geoapifyKey: process.env.EXPO_PUBLIC_GEOAPIFY_KEY || "",
    eas: {
      projectId: "c9851d8e-692d-415f-986b-3c84e5e451fc",
    },
  },
});