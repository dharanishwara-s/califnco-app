import { PermissionsAndroid, Platform } from "react-native";
import messaging from "@react-native-firebase/messaging";
import firestore from "@react-native-firebase/firestore";

export async function registerAndSyncFcmToken(uid: string): Promise<string | null> {
  try {
    if (Platform.OS === "android" && Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        return null;
      }
    }

    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (!enabled) return null;

    const token = await messaging().getToken();
    if (!token) return null;

    await firestore()
      .collection("users")
      .doc(uid)
      .update({
        fcmTokens: firestore.FieldValue.arrayUnion(token),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });

    return token;
  } catch (err) {
    console.warn("[fcm] registration skipped:", err);
    return null;
  }
}
