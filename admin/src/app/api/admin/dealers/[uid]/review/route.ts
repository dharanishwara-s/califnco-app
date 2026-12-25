import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guard";
import { getAdminDb } from "@/lib/firebase-admin";
import { notifyUser } from "@/lib/notify";

const reviewSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ uid: string }> }
) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  const { uid } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getAdminDb();
  const userRef = db.collection("users").doc(uid);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    return NextResponse.json({ error: "Dealer account not found." }, { status: 404 });
  }
  if (userSnap.data()?.role !== "dealer") {
    return NextResponse.json(
      { error: "Target user is not a dealer account." },
      { status: 400 }
    );
  }

  const { decision, reason } = parsed.data;
  await userRef.update({
    dealerStatus: decision,
    dealerRejectionReason: decision === "rejected" ? reason || "Application did not meet dealer criteria." : null,
    dealerReviewedAt: FieldValue.serverTimestamp(),
    dealerReviewedBy: auth.ctx.uid,
    updatedAt: FieldValue.serverTimestamp(),
  });

  const notifyResult = await notifyUser({
    uid,
    title:
      decision === "approved"
        ? "Dealer Account Approved!"
        : "Dealer Application Update",
    body:
      decision === "approved"
        ? "Welcome to Califnco Wholesale. Log in to unlock dealer prices and place bulk orders."
        : `Your dealer application was not approved. Reason: ${reason || "Application did not meet dealer criteria."}`,
    type: "dealer",
    entityId: uid,
  });

  return NextResponse.json({
    ok: true,
    uid,
    dealerStatus: decision,
    notificationChannels: notifyResult.channels,
  });
}
