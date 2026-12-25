import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, getAdminMessaging } from "../firebase-admin";
import type { NotificationChannelStatus } from "@/types";

export async function sendFcmPush(params: {
  uid: string;
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<NotificationChannelStatus> {
  const uniqueTokens = Array.from(new Set(params.tokens.filter(Boolean)));
  if (uniqueTokens.length === 0) {
    return "skipped";
  }

  try {
    const response = await getAdminMessaging().sendEachForMulticast({
      tokens: uniqueTokens,
      notification: {
        title: params.title,
        body: params.body,
      },
      data: params.data || {},
      android: {
        priority: "high",
        notification: {
          channelId: "califnco_default",
          sound: "default",
        },
      },
    });

    // Prune invalid / unregistered FCM tokens cleanly
    const deadTokens: string[] = [];
    response.responses.forEach((res, index) => {
      if (!res.success) {
        const code = res.error?.code;
        if (
          code === "messaging/registration-token-not-registered" ||
          code === "messaging/invalid-registration-token"
        ) {
          deadTokens.push(uniqueTokens[index]!);
        }
      }
    });

    if (deadTokens.length > 0) {
      await getAdminDb()
        .collection("users")
        .doc(params.uid)
        .update({
          fcmTokens: FieldValue.arrayRemove(...deadTokens),
        });
    }

    return response.successCount > 0 ? "sent" : "failed";
  } catch (err) {
    console.error("[notify:fcm] failed:", err);
    return "failed";
  }
}
