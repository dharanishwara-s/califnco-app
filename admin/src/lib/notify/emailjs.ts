import type { NotificationChannelStatus } from "@/types";

export async function sendEmailViaEmailJS(params: {
  toEmail: string;
  toName: string;
  subject: string;
  message: string;
  entityId?: string | null;
}): Promise<NotificationChannelStatus> {
  const serviceId = process.env.EMAILJS_SERVICE_ID;
  const templateId = process.env.EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY;
  const privateKey = process.env.EMAILJS_PRIVATE_KEY;

  if (!serviceId || !templateId || !publicKey) {
    return "skipped";
  }

  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        accessToken: privateKey || undefined,
        template_params: {
          to_email: params.toEmail,
          to_name: params.toName,
          subject: params.subject,
          message: params.message,
          reference_id: params.entityId || "",
        },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[notify:emailjs] HTTP", res.status, text);
      return "failed";
    }

    return "sent";
  } catch (err) {
    console.error("[notify:emailjs] error:", err);
    return "failed";
  }
}
