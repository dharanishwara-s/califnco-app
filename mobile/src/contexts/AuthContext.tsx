import React, { createContext, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import auth, { type FirebaseAuthTypes } from "@react-native-firebase/auth";
import firestore from "@react-native-firebase/firestore";
import { makeReferralCode } from "@/lib/format";
import { registerAndSyncFcmToken } from "@/lib/notifications";
import type { DealerProfile, UserProfile } from "@/types";

interface AuthContextValue {
  firebaseUser: FirebaseAuthTypes.User | null;
  profile: UserProfile | null;
  loading: boolean;
  isApprovedDealer: boolean;
  login: (email: string, password: string) => Promise<void>;
  registerCustomer: (params: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  registerDealer: (params: {
    name: string;
    email: string;
    phone: string;
    password: string;
    dealerProfile: DealerProfile;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (Platform.OS === "web") {
      setLoading(false);
      return;
    }

    let unsubProfile: (() => void) | null = null;
    let active = true;
    let syncedFcmUid: string | null = null;
    let profileTimeout: ReturnType<typeof setTimeout> | null = null;

    const clearTimers = () => {
      clearTimeout(authTimeout);
      if (profileTimeout) {
        clearTimeout(profileTimeout);
        profileTimeout = null;
      }
    };

    const authTimeout = setTimeout(() => {
      if (active) {
        console.warn("[auth] onAuthStateChanged timeout (3500ms); unblocking UI");
        setLoading(false);
      }
    }, 3500);

    const unsubAuth = auth().onAuthStateChanged((user) => {
      clearTimers();
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setFirebaseUser(user);
      if (!user) {
        syncedFcmUid = null;
        setProfile(null);
        setLoading(false);
        return;
      }

      // A signed-in user still needs its Firestore profile before IndexGate
      // can choose the customer/dealer destination.
      setLoading(true);
      profileTimeout = setTimeout(() => {
        if (active) {
          console.warn("[auth] Firestore profile snapshot timeout (4000ms); unblocking UI");
          setLoading(false);
        }
      }, 4000);

      unsubProfile = firestore()
        .collection("users")
        .doc(user.uid)
        .onSnapshot(
          (snap) => {
            if (profileTimeout) {
              clearTimeout(profileTimeout);
              profileTimeout = null;
            }
            if (snap.exists && syncedFcmUid !== user.uid) {
              syncedFcmUid = user.uid;
              Promise.resolve(registerAndSyncFcmToken(user.uid)).catch((err) => {
                console.warn("FCM sync failed:", err);
              });
            }
            setProfile(snap.exists ? (snap.data() as UserProfile) : null);
            setLoading(false);
          },
          (err) => {
            if (profileTimeout) {
              clearTimeout(profileTimeout);
              profileTimeout = null;
            }
            console.warn("Profile snapshot error:", err);
            setProfile(null);
            setLoading(false);
          }
        );
    });

    return () => {
      active = false;
      clearTimers();
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const login = async (email: string, password: string) => {
    // Keep IndexGate waiting while Firebase emits the auth event and the
    // user's Firestore profile is loaded.
    setLoading(true);
    try {
      await auth().signInWithEmailAndPassword(email.trim(), password);
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const registerCustomer = async (params: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    const cred = await auth().createUserWithEmailAndPassword(
      params.email.trim(),
      params.password
    );
    await cred.user.updateProfile({ displayName: params.name.trim() });

    await firestore()
      .collection("users")
      .doc(cred.user.uid)
      .set({
        uid: cred.user.uid,
        email: cred.user.email || params.email.trim().toLowerCase(),
        name: params.name.trim(),
        phone: params.phone.trim(),
        role: "customer",
        dealerStatus: "none",
        dealerProfile: null,
        dealerRejectionReason: null,
        dealerReviewedAt: null,
        dealerReviewedBy: null,
        addresses: [],
        fcmTokens: [],
        referralCode: makeReferralCode(),
        referredBy: null,
        referralPoints: 0,
        createdAt: firestore.FieldValue.serverTimestamp(),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  };

  const registerDealer = async (params: {
    name: string;
    email: string;
    phone: string;
    password: string;
    dealerProfile: DealerProfile;
  }) => {
    const cred = await auth().createUserWithEmailAndPassword(
      params.email.trim(),
      params.password
    );
    await cred.user.updateProfile({ displayName: params.name.trim() });

    const cleanDealerProfile: DealerProfile = {
      businessName: params.dealerProfile.businessName.trim(),
      businessAddress: params.dealerProfile.businessAddress.trim(),
      city: params.dealerProfile.city.trim(),
      ...(params.dealerProfile.gstNumber?.trim()
        ? { gstNumber: params.dealerProfile.gstNumber.trim() }
        : {}),
      ...(params.dealerProfile.expectedMonthlyVolume?.trim()
        ? { expectedMonthlyVolume: params.dealerProfile.expectedMonthlyVolume.trim() }
        : {}),
    };

    await firestore()
      .collection("users")
      .doc(cred.user.uid)
      .set({
        uid: cred.user.uid,
        email: cred.user.email || params.email.trim().toLowerCase(),
        name: params.name.trim(),
        phone: params.phone.trim(),
        role: "dealer",
        dealerStatus: "pending",
        dealerProfile: cleanDealerProfile,
        dealerRejectionReason: null,
        dealerReviewedAt: null,
        dealerReviewedBy: null,
        addresses: [],
        fcmTokens: [],
        referralCode: makeReferralCode(),
        referredBy: null,
        referralPoints: 0,
        createdAt: firestore.FieldValue.serverTimestamp(),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  };

  const logout = async () => {
    try {
      await auth().signOut();
    } catch (err) {
      console.log("[SIGNOUT] auth().signOut() error:", err);
    } finally {
      setFirebaseUser(null);
      setProfile(null);
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        isApprovedDealer:
          profile?.role === "dealer" && profile?.dealerStatus === "approved",
        login,
        registerCustomer,
        registerDealer,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider.");
  return ctx;
}
