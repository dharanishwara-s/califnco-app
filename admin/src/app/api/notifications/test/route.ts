import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guard";
import { notifyUser } from "@/lib/notify";

const testSchema = z.object({
  uid: z.string().min(1),
  title: z.string().min(1).max(100).default("Califnco Test Alert"),
  body: z.string().min(1).max(300).default("FCM, EmailJS, and TextBee pipeline check."),
});

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  const parsed = testSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = await notifyUser({
    uid: parsed.data.uid,
    title: parsed.data.title,
    body: parsed.data.body,
    type: "promo",
  });

  return NextResponse.json({ ok: true, ...result });
}
