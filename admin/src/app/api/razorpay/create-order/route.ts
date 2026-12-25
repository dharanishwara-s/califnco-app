import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { getAdminDb } from "@/lib/firebase-admin";
import { generateOrderId } from "@/lib/id-generator";
import { computeServerOrderPricing } from "@/lib/pricing";
import { getRazorpayClient, getRazorpayPublicKeyId } from "@/lib/razorpay";

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(500),
      })
    )
    .min(1)
    .max(50),
  deliveryAddress: z.object({
    label: z.string().min(1).max(60),
    line1: z.string().min(3).max(200),
    line2: z.string().max(200).optional(),
    city: z.string().min(2).max(80),
    state: z.string().min(2).max(80),
    pincode: z.string().regex(/^\d{6}$/, "Pincode must be 6 digits."),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  redeemPoints: z.number().int().min(0).max(100000).optional(),
  notes: z.string().max(300).optional(),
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

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const pricing = await computeServerOrderPricing({
      user: auth.ctx.profile,
      requestedItems: parsed.data.items,
      redeemPoints: parsed.data.redeemPoints || 0,
    });

    const orderId = generateOrderId();
    const amountPaise = Math.round(pricing.totalAmount * 100);

    const razorpayOrder = await getRazorpayClient().orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: orderId,
      notes: {
        orderId,
        userId: auth.ctx.uid,
        orderType: pricing.orderType,
      },
    });

    const db = getAdminDb();
    await db.collection("orders").doc(orderId).set({
      orderId,
      userId: auth.ctx.uid,
      userEmail: auth.ctx.email,
      userName: auth.ctx.profile.name,
      userPhone: auth.ctx.profile.phone,
      orderType: pricing.orderType,
      items: pricing.items,
      subtotal: pricing.subtotal,
      discountAmount: pricing.discountAmount,
      referralPointsUsed: pricing.referralPointsUsed,
      deliveryFee: pricing.deliveryFee,
      totalAmount: pricing.totalAmount,
      currency: "INR",
      deliveryAddress: parsed.data.deliveryAddress,
      paymentMethod: "razorpay_test",
      paymentStatus: "pending",
      razorpayOrderId: razorpayOrder.id,
      razorpayPaymentId: null,
      razorpaySignatureVerified: false,
      status: "pending_payment",
      statusHistory: [
        {
          status: "pending_payment",
          note: "Order created; awaiting Razorpay Test Mode payment.",
          changedBy: auth.ctx.uid,
          at: new Date(),
        },
      ],
      notes: parsed.data.notes || null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      orderId,
      razorpayOrderId: razorpayOrder.id,
      razorpayKeyId: getRazorpayPublicKeyId(),
      amountPaise,
      currency: "INR",
      pricing,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create order.";
    console.error("[razorpay/create-order]", err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
