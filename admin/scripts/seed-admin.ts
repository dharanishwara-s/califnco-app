import { FieldValue } from "firebase-admin/firestore";
import { loadScriptEnv } from "./env-loader";
import { getAdminAuth, getAdminDb } from "../src/lib/firebase-admin";
import { generateReferralCode } from "../src/lib/id-generator";

loadScriptEnv();

async function main(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL || "admin@califnco.com";
  const password = process.env.SEED_ADMIN_PASSWORD;
  const displayName = process.env.SEED_ADMIN_NAME || "Califnco Admin";
  const phone = process.env.SEED_ADMIN_PHONE || "+919876543210";

  if (!password || password.length < 8) {
    console.error("Set SEED_ADMIN_PASSWORD (min 8 chars) in admin/.env before running.");
    process.exit(1);
  }

  const auth = getAdminAuth();
  const db = getAdminDb();

  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
    await auth.updateUser(userRecord.uid, { password, displayName });
    console.log(`Updated existing Auth user: ${email} (${userRecord.uid})`);
  } catch {
    userRecord = await auth.createUser({
      email,
      password,
      displayName,
      emailVerified: true,
    });
    console.log(`Created new Auth user: ${email} (${userRecord.uid})`);
  }

  await db.collection("users").doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      email,
      name: displayName,
      phone,
      role: "admin",
      dealerStatus: "none",
      dealerProfile: null,
      dealerRejectionReason: null,
      dealerReviewedAt: null,
      dealerReviewedBy: null,
      addresses: [],
      fcmTokens: [],
      referralCode: generateReferralCode(),
      referredBy: null,
      referralPoints: 0,
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log(`Admin Firestore profile ready for ${email}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
