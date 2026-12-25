import { useEffect, useState } from "react";
import firestore from "@react-native-firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import type { Order } from "@/types";

export function useMyOrders() {
  const { firebaseUser } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) {
      setOrders([]);
      setLoading(false);
      return;
    }

    const unsub = firestore()
      .collection("orders")
      .where("userId", "==", firebaseUser.uid)
      .orderBy("createdAt", "desc")
      .onSnapshot(
        (snap) => {
          setOrders(snap.docs.map((d) => d.data() as Order));
          setLoading(false);
        },
        () => setLoading(false)
      );

    return () => unsub();
  }, [firebaseUser]);

  return { orders, loading };
}
