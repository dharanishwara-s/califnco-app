# Califnco Water Purifier App

E-commerce water purifier platform built on **₹0 free tiers only** (no Cloud Functions, no Firebase Storage).

- **Mobile App (`mobile/`):** Expo React Native (TypeScript, development build), Android package `com.dharanishwara.califnco`
- **Admin Panel & API (`admin/`):** Next.js (App Router, TypeScript, Tailwind) deployed on Vercel
- **Auth & DB:** Firebase Auth (Email/Password only) + Cloud Firestore (`califnco-app-ea210`)
- **Images:** Cloudinary free tier
- **Payments:** Razorpay Test Mode (`rzp_test_`)
- **Maps & Geocoding:** Leaflet + OpenStreetMap tiles (with attribution) + Geoapify free API
- **Notifications:** Firebase FCM HTTP v1 (via `firebase-admin`), EmailJS (email), TextBee (SMS)

## Quick Structure

```text
califnco-app/
├── google-services.json       # Android Firebase config (com.dharanishwara.califnco)
├── firebase.json              # Firestore rules & indexes deployment config
├── .firebaserc                # Default project: califnco-app-ea210
├── firestore.rules            # Security rules (strict role/approval & server-only orders)
├── firestore.indexes.json     # Composite Firestore indexes
├── admin/                     # Next.js admin panel, API routes, seed & upload scripts
└── mobile/                    # Expo React Native TypeScript app (Customer + Dealer)
```

## Security Guarantees

1. **Role & Dealer Approval Escalation Blocked:** In `firestore.rules`, users can only self-create profiles as `role: "customer"` (`dealerStatus: "none"`) or `role: "dealer"` (`dealerStatus: "pending"`). Owners can never edit `role`, `dealerStatus`, approval metadata, or `referralPoints`. Wholesale prices live in `dealerPricing/{productId}` and are readable only by approved dealers and admins.
2. **Server-Verified Order Totals & Payments:** Client writes to `orders/{orderId}` are completely denied (`allow create, update, delete: if false`). All order totals, wholesale/bulk-tier prices, MOQ checks, referral discounts, stock checks, and Razorpay HMAC-SHA256 signatures are verified server-side in `admin/src/app/api/razorpay/*` using `firebase-admin`.

## Phase 1: Deploy Firestore Rules & Indexes

```bash
# Once Firebase CLI is installed and logged in
npx firebase-tools login
npx firebase-tools deploy --only firestore
```

*(Make sure Email/Password sign-in is enabled in Firebase Console → Authentication → Sign-in method, and Firestore Database is created in production mode.)*

## Phase 2: Upload Images & Seed Firestore

Run these inside `admin/` after configuring `admin/.env`:

```bash
cd admin
npm install
npm run upload:images
npm run seed:products -- --allow-missing-images
npm run seed:admin
npm run seed:demo
```

- Seeds **52 products** + **`dealerPricing`** docs into Firestore.
- Creates **Admin** (`admin@califnco.com`), **Customer** (`customer.demo@califnco.com`), and pending **Dealer** (`dealer.demo@califnco.com`) accounts in Firebase Auth and Firestore.
- *(Optional)* Check `admin/scripts/image-verification-list.md` to fill in any remaining product images, then re-run `npm run upload:images` and `npm run seed:products`.

## Phase 3: Deploy Admin Panel (`admin/`) to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import this repository.
2. Set **Root Directory** to `admin` and keep **Framework Preset** as **Next.js**.
3. Copy all variables from `admin/.env` into Vercel **Environment Variables** — **skip** `SEED_ADMIN_*` and `SEED_DEMO_*`.
   - Keep `FIREBASE_PRIVATE_KEY` on a single line with `\n` characters intact.
4. Click **Deploy** and verify login at your live Vercel URL with `admin@califnco.com`.

## Phase 4: Build & Test Mobile App (`mobile/`)

1. Update the API base URL in `mobile/` to point to your live Vercel admin URL.
2. Build the Android APK via EAS:

```bash
cd mobile
npm install
npx eas build --platform android --profile preview
```

3. Install the generated APK on your Android device and verify:
   - Customer and Dealer login / registration
   - Product catalog, search, filter, and detail screens
   - Cart, checkout, Razorpay test payment, and order history
   - Address selection via Leaflet + OpenStreetMap + Geoapify
   - Service booking and push/email/SMS notifications

## Phase 5: Demo & Verification

- **Admin Panel:** Verify live orders (`onSnapshot`), status updates, dealer approval, and service desk requests.
- **Mobile App:** Record a 3-minute walkthrough covering customer shopping/checkout, dealer bulk pricing, and admin order management.

## Notes

- **Never commit secrets:** `admin/.env` and service account keys are ignored by `.gitignore`.