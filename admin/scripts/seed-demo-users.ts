import { FieldValue } from "firebase-admin/firestore";
import { loadScriptEnv } from "./env-loader";
import { getAdminAuth, getAdminDb } from "../src/lib/firebase-admin";
import { generateReferralCode } from "../src/lib/id-generator";

loadScriptEnv();

async function ensureUser(params: {
  email: string;
  password: string;
  name: string;
  phone: string;
  role: "customer" | "dealer";
  dealerStatus: "none" | "pending";
  dealerProfile: Record<string, string> | null;
}) {
  const auth = getAdminAuth();
  const db = getAdminDb();

  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(params.email);
  } catch {
    userRecord = await auth.createUser({
      email: params.email,
      password: params.password,
      displayName: params.name,
      emailVerified: true,
    });
  }

  await db.collection("users").doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      email: params.email,
      name: params.name,
      phone: params.phone,
      role: params.role,
      dealerStatus: params.dealerStatus,
      dealerProfile: params.dealerProfile,
      dealerRejectionReason: null,
      dealerReviewedAt: null,
      dealerReviewedBy: null,
      addresses: [
        {
          id: "addr-home",
          label: "Home",
          line1: "14 Anna Salai, Saidapet",
          city: "Chennai",
          state: "Tamil Nadu",
          pincode: "600015",
          lat: 13.0213,
          lng: 80.2231,
          isDefault: true,
        },
      ],
      fcmTokens: [],
      referralCode: generateReferralCode(),
      referredBy: null,
      referralPoints: 150,
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log(`Seeded ${params.role} (${params.dealerStatus}): ${params.email}`);
}

async function main(): Promise<void> {
  const demoPassword = process.env.SEED_DEMO_PASSWORD || "Califnco@123";

  await ensureUser({
    email: "customer.demo@califnco.com",
    password: demoPassword,
    name: "Arjun Krishnan",
    phone: "+919876543211",
    role: "customer",
    dealerStatus: "none",
    dealerProfile: null,
  });

  await ensureUser({
    email: "dealer.demo@califnco.com",
    password: demoPassword,
    name: "Priya Water Traders",
    phone: "+919876543212",
    role: "dealer",
    dealerStatus: "pending",
    dealerProfile: {
      businessName: "Priya Water Traders Pvt Ltd",
      gstNumber: "33AABCP1234A1Z5",
      businessAddress: "88 Mount Road, Guindy",
      city: "Chennai",
      expectedMonthlyVolume: "50-100 units",
    },
  });

  console.log("\nDemo accounts seeded (password: SEED_DEMO_PASSWORD env var or default).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
