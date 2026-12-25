import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guard";
import { getAdminDb } from "@/lib/firebase-admin";
import { notifyUser } from "@/lib/notify";
import type { Order } from "@/types";

const statusSchema = z.object({
  status: z.enum(["confirmed", "packed", "shipped", "delivered", "cancelled"]),
  note: z.string().max(300).optional(),
});

const STATUS_LABELS: Record<string, string> = {
  confirmed: "Confirmed",
  packed: "Packed & Ready",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  const { orderId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getAdminDb();
  const orderRef = db.collection("orders").doc(orderId);
  const snap = await orderRef.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const order = snap.data() as Order;
  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];

  await orderRef.update({
    status: parsed.data.status,
    statusHistory: [
      ...history,
      {
        status: parsed.data.status,
        note: parsed.data.note || `Marked as ${STATUS_LABELS[parsed.data.status]}.`,
        changedBy: auth.ctx.uid,
        at: new Date(),
      },
    ],
    updatedAt: FieldValue.serverTimestamp(),
  });

  const notifyResult = await notifyUser({
    uid: order.userId,
    title: `Order ${orderId} — ${STATUS_LABELS[parsed.data.status]}`,
    body: parsed.data.note || `Your Califnco order status is now ${STATUS_LABELS[parsed.data.status]}.`,
    type: "order",
    entityId: orderId,
  });

  return NextResponse.json({
    ok: true,
    orderId,
    status: parsed.data.status,
    notificationChannels: notifyResult.channels,
  });
}
