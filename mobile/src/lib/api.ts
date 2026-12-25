import Constants from "expo-constants";
import auth from "@react-native-firebase/auth";

const API_BASE_URL: string = (
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  "http://10.0.2.2:3000"
).replace(/\/+$/, "");

export async function apiRequest<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown } = {}
): Promise<T> {
  const currentUser = auth().currentUser;
  if (!currentUser) {
    throw new Error("Please sign in to continue.");
  }

  const token = await currentUser.getIdToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status}).`);
  }
  return data;
}
