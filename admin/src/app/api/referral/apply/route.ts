import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { getAdminDb } from "@/lib/firebase-admin";
import { notifyUser } from "@/lib/notify";

const applySchema = z.object({
  referralCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(5)
    .max(20),
});

const REFERRER_BONUS = 100;
const REFEREE_BONUS = 50;

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = applySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid referral code." }, { status: 400 });
  }

  const code = parsed.data.referralCode;
  const db = getAdminDb();

  if (auth.ctx.profile.referredBy) {
    return NextResponse.json(
      { error: "You have already redeemed a referral code." },
      { status: 400 }
    );
  }
  if (auth.ctx.profile.referralCode === code) {
    return NextResponse.json(
      { error: "You cannot use your own referral code." },
      { status: 400 }
    );
  }

  const referrerQuery = await db
    .collection("users")
    .where("referralCode", "==", code)
    .limit(1)
    .get();

  if (referrerQuery.empty) {
    return NextResponse.json({ error: "Referral code not found." }, { status: 404 });
  }

  const referrerDoc = referrerQuery.docs[0]!;
  if (referrerDoc.id === auth.ctx.uid) {
    return NextResponse.json(
      { error: "You cannot use your own referral code." },
      { status: 400 }
    );
  }

  const refereeRef = db.collection("users").doc(auth.ctx.uid);
  const referralLogRef = db.collection("referrals").doc();

  await db.runTransaction(async (tx) => {
    const freshReferee = await tx.get(refereeRef);
    if (freshReferee.data()?.referredBy) {
      throw new Error("Referral code already redeemed.");
    }

    tx.update(referrerDoc.ref, {
      referralPoints: FieldValue.increment(REFERRER_BONUS),
      updatedAt: FieldValue.serverTimestamp(),
    });
    tx.update(refereeRef, {
      referredBy: referrerDoc.id,
      referralPoints: FieldValue.increment(REFEREE_BONUS),
      updatedAt: FieldValue.serverTimestamp(),
    });
    tx.set(referralLogRef, {
      referrerUid: referrerDoc.id,
      refereeUid: auth.ctx.uid,
      refereeEmail: auth.ctx.email,
      referralCode: code,
      rewardPoints: REFERRER_BONUS,
      refereeBonus: REFEREE_BONUS,
      status: "credited",
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  await notifyUser({
    uid: referrerDoc.id,
    title: "Referral Bonus Credited!",
    body: `${auth.ctx.profile.name} joined Califnco with your code ${code}. You earned ${REFERRER_BONUS} points (₹${REFERRER_BONUS} off)!`,
    type: "referral",
    entityId: referralLogRef.id,
    skipSms: true,
  });

  return NextResponse.json({
    ok: true,
    refereeBonus: REFEREE_BONUS,
    message: `Applied! You earned ${REFEREE_BONUS} referral points.`,
  });
}
