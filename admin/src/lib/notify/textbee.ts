import type { NotificationChannelStatus } from "@/types";

function normalizeIndianPhone(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+")) return cleaned;
  if (cleaned.length === 10) return `+91${cleaned}`;
  if (cleaned.length === 12 && cleaned.startsWith("91")) return `+${cleaned}`;
  return cleaned;
}

export async function sendSmsViaTextBee(params: {
  phone: string;
  message: string;
}): Promise<NotificationChannelStatus> {
  const apiKey = process.env.TEXTBEE_API_KEY;
  const deviceId = process.env.TEXTBEE_DEVICE_ID;

  if (!apiKey || !deviceId || !params.phone) {
    return "skipped";
  }

  try {
    const recipient = normalizeIndianPhone(params.phone);
    const res = await fetch(
      `https://api.textbee.dev/api/v1/gateway/devices/${encodeURIComponent(deviceId)}/send-sms`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({
          recipients: [recipient],
          message: params.message,
        }),
      }
    );

    if (!res.ok) {
      const text = await res.text();
      console.error("[notify:textbee] HTTP", res.status, text);
      return "failed";
    }

    return "sent";
  } catch (err) {
    console.error("[notify:textbee] error:", err);
    return "failed";
  }
}
