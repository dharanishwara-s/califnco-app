import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "../firebase-admin";
import { sendFcmPush } from "./fcm";
import { sendEmailViaEmailJS } from "./emailjs";
import { sendSmsViaTextBee } from "./textbee";
import type { NotificationChannelStatus, UserProfile } from "@/types";

export interface NotifyUserParams {
  uid: string;
  title: string;
  body: string;
  type: "order" | "dealer" | "service" | "referral" | "promo";
  entityId?: string | null;
  skipEmail?: boolean;
  skipSms?: boolean;
}

export interface NotifyUserResult {
  notificationId: string;
  channels: {
    fcm: NotificationChannelStatus;
    email: NotificationChannelStatus;
    sms: NotificationChannelStatus;
  };
}

/**
 * Dispatches FCM push, EmailJS email, and TextBee SMS in parallel and records
 * the notification + per-channel delivery status in Firestore `notifications`.
 * Never throws on individual channel failures.
 */
export async function notifyUser(params: NotifyUserParams): Promise<NotifyUserResult> {
  const db = getAdminDb();
  const userSnap = await db.collection("users").doc(params.uid).get();
  const user = userSnap.exists ? (userSnap.data() as UserProfile) : null;

  const [fcm, email, sms] = await Promise.all([
    user?.fcmTokens?.length
      ? sendFcmPush({
          uid: params.uid,
          tokens: user.fcmTokens,
          title: params.title,
          body: params.body,
          data: {
            type: params.type,
            entityId: params.entityId || "",
          },
        })
      : Promise.resolve<NotificationChannelStatus>("skipped"),
    !params.skipEmail && user?.email
      ? sendEmailViaEmailJS({
          toEmail: user.email,
          toName: user.name || "Customer",
          subject: params.title,
          message: params.body,
          entityId: params.entityId,
        })
      : Promise.resolve<NotificationChannelStatus>("skipped"),
    !params.skipSms && user?.phone
      ? sendSmsViaTextBee({
          phone: user.phone,
          message: `${params.title}: ${params.body}`,
        })
      : Promise.resolve<NotificationChannelStatus>("skipped"),
  ]);

  const ref = db.collection("notifications").doc();
  await ref.set({
    userId: params.uid,
    title: params.title,
    body: params.body,
    type: params.type,
    entityId: params.entityId || null,
    channels: { fcm, email, sms },
    read: false,
    readAt: null,
    createdAt: FieldValue.serverTimestamp(),
  });

  return {
    notificationId: ref.id,
    channels: { fcm, email, sms },
  };
}
