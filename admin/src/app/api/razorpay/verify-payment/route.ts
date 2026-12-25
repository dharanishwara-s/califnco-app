import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { getAdminDb } from "@/lib/firebase-admin";
import { notifyUser } from "@/lib/notify";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { formatINR } from "@/lib/utils";
import type { Order } from "@/types";

const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    parsed.data;

  const db = getAdminDb();
  const orderRef = db.collection("orders").doc(orderId);

  try {
    const preSnap = await orderRef.get();
    if (!preSnap.exists) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const existing = preSnap.data() as Order;
    if (existing.userId !== auth.ctx.uid) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (existing.razorpayOrderId !== razorpay_order_id) {
      return NextResponse.json(
        { error: "Razorpay order ID mismatch." },
        { status: 400 }
      );
    }

    const isValid = verifyRazorpaySignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!isValid) {
      await orderRef.update({
        paymentStatus: "failed",
        updatedAt: FieldValue.serverTimestamp(),
      });
      return NextResponse.json(
        { error: "Invalid payment signature. Order was not confirmed." },
        { status: 400 }
      );
    }

    // Idempotent atomic transaction: confirm order, decrement stock, deduct points
    let newlyConfirmed = false;
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(orderRef);
      const order = snap.data() as Order;

      if (order.paymentStatus === "paid") {
        return; // Already confirmed earlier
      }

      // Check & read all products inside transaction before writes
      const productSnaps = await Promise.all(
        order.items.map((item) => tx.get(db.collection("products").doc(item.productId)))
      );

      for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i]!;
        const pSnap = productSnaps[i]!;
        if (!pSnap.exists) {
          throw new Error(`Product missing: ${item.productId}`);
        }
        const currentStock = Number(pSnap.data()?.stock ?? 0);
        const nextStock = Math.max(0, currentStock - item.quantity);
        tx.update(pSnap.ref, {
          stock: nextStock,
          inStock: nextStock > 0,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      if (order.referralPointsUsed && order.referralPointsUsed > 0) {
        const userRef = db.collection("users").doc(order.userId);
        const uSnap = await tx.get(userRef);
        const currentPts = Number(uSnap.data()?.referralPoints ?? 0);
        tx.update(userRef, {
          referralPoints: Math.max(0, currentPts - order.referralPointsUsed),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
      tx.update(orderRef, {
        paymentStatus: "paid",
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignatureVerified: true,
        status: "confirmed",
        statusHistory: [
          ...history,
          {
            status: "confirmed",
            note: `Payment verified (${razorpay_payment_id}).`,
            changedBy: "system",
            at: new Date(),
          },
        ],
        updatedAt: FieldValue.serverTimestamp(),
      });

      newlyConfirmed = true;
    });

    // Best-effort clear user's Firestore cart
    const cartItemsSnap = await db
      .collection("carts")
      .doc(auth.ctx.uid)
      .collection("items")
      .get();
    if (!cartItemsSnap.empty) {
      const batch = db.batch();
      cartItemsSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }

    let notificationChannels = null;
    if (newlyConfirmed) {
      const label = existing.orderType === "bulk" ? "Bulk order" : "Order";
      const result = await notifyUser({
        uid: auth.ctx.uid,
        title: `${label} Confirmed (${orderId})`,
        body: `Payment of ${formatINR(existing.totalAmount)} received successfully. We are preparing your Califnco items for dispatch.`,
        type: "order",
        entityId: orderId,
      });
      notificationChannels = result.channels;
    }

    return NextResponse.json({
      verified: true,
      orderId,
      status: "confirmed",
      paymentStatus: "paid",
      paymentId: razorpay_payment_id,
      notificationChannels,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment verification failed.";
    console.error("[razorpay/verify-payment]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
