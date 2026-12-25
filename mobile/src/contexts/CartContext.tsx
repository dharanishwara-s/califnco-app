import React, { createContext, useContext, useEffect, useState } from "react";
import firestore from "@react-native-firebase/firestore";
import { useAuth } from "./AuthContext";
import type { Address, CartItem } from "@/types";

interface CartContextValue {
  items: CartItem[];
  totalUnits: number;
  selectedAddress: Omit<Address, "id" | "isDefault"> | null;
  setSelectedAddress: (addr: Omit<Address, "id" | "isDefault"> | null) => void;
  setItemQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Omit<
    Address,
    "id" | "isDefault"
  > | null>(null);

  useEffect(() => {
    if (!firebaseUser) {
      setItems([]);
      setSelectedAddress(null);
      return;
    }

    const unsub = firestore()
      .collection("carts")
      .doc(firebaseUser.uid)
      .collection("items")
      .onSnapshot((snap) => {
        setItems(snap.docs.map((d) => d.data() as CartItem));
      });

    return () => unsub();
  }, [firebaseUser]);

  useEffect(() => {
    if (!selectedAddress && profile?.addresses?.length) {
      const def = profile.addresses.find((a) => a.isDefault) || profile.addresses[0]!;
      setSelectedAddress({
        label: def.label,
        line1: def.line1,
        line2: def.line2,
        city: def.city,
        state: def.state,
        pincode: def.pincode,
        lat: def.lat,
        lng: def.lng,
      });
    }
  }, [profile, selectedAddress]);

  const setItemQuantity = async (productId: string, quantity: number) => {
    if (!firebaseUser) throw new Error("Please log in first.");
    const ref = firestore()
      .collection("carts")
      .doc(firebaseUser.uid)
      .collection("items")
      .doc(productId);

    if (quantity <= 0) {
      await ref.delete();
      return;
    }

    const clamped = Math.min(500, Math.round(quantity));
    await ref.set(
      {
        productId,
        quantity: clamped,
        addedAt: firestore.FieldValue.serverTimestamp(),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  };

  const removeItem = async (productId: string) => {
    if (!firebaseUser) return;
    await firestore()
      .collection("carts")
      .doc(firebaseUser.uid)
      .collection("items")
      .doc(productId)
      .delete();
  };

  const clearCart = async () => {
    if (!firebaseUser) return;
    const snap = await firestore()
      .collection("carts")
      .doc(firebaseUser.uid)
      .collection("items")
      .get();
    if (snap.empty) return;
    const batch = firestore().batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  };

  const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalUnits,
        selectedAddress,
        setSelectedAddress,
        setItemQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider.");
  return ctx;
}
