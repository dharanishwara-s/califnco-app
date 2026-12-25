import React, { createContext, useContext, useEffect, useState } from "react";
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
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = auth().onAuthStateChanged((user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      registerAndSyncFcmToken(user.uid);

      unsubProfile = firestore()
        .collection("users")
        .doc(user.uid)
        .onSnapshot(
          (snap) => {
            setProfile(snap.exists ? (snap.data() as UserProfile) : null);
            setLoading(false);
          },
          () => {
            setProfile(null);
            setLoading(false);
          }
        );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const login = async (email: string, password: string) => {
    await auth().signInWithEmailAndPassword(email.trim(), password);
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
        dealerProfile: params.dealerProfile,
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
    await auth().signOut();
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
