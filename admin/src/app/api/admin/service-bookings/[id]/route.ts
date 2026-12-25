import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guard";
import { getAdminDb } from "@/lib/firebase-admin";
import { notifyUser } from "@/lib/notify";
import type { ServiceBooking } from "@/types";

const updateSchema = z.object({
  status: z.enum(["requested", "scheduled", "in_progress", "completed", "cancelled"]),
  assignedTechnician: z.string().max(120).nullable().optional(),
  adminNotes: z.string().max(400).nullable().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getAdminDb();
  const ref = db.collection("serviceBookings").doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Service booking not found." }, { status: 404 });
  }

  const booking = snap.data() as ServiceBooking;
  await ref.update({
    status: parsed.data.status,
    assignedTechnician:
      parsed.data.assignedTechnician !== undefined
        ? parsed.data.assignedTechnician
        : booking.assignedTechnician,
    adminNotes:
      parsed.data.adminNotes !== undefined
        ? parsed.data.adminNotes
        : booking.adminNotes,
    updatedAt: FieldValue.serverTimestamp(),
  });

  const techNote = parsed.data.assignedTechnician
    ? ` Technician: ${parsed.data.assignedTechnician}.`
    : "";
  const notifyResult = await notifyUser({
    uid: booking.userId,
    title: `Service ${id} — ${parsed.data.status.replace("_", " ").toUpperCase()}`,
    body: `Your ${booking.serviceType.replace("_", " ")} request for ${booking.productName} is now ${parsed.data.status.replace("_", " ")}.${techNote}`,
    type: "service",
    entityId: id,
  });

  return NextResponse.json({
    ok: true,
    bookingId: id,
    status: parsed.data.status,
    notificationChannels: notifyResult.channels,
  });
}
