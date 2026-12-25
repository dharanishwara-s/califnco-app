# Califnco Water Purifier App — Section 1 (Mobile App + Admin Panel)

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
