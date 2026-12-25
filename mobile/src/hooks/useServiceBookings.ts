import { useEffect, useState } from "react";
import firestore from "@react-native-firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import type { ServiceBooking } from "@/types";

export function useMyServiceBookings() {
  const { firebaseUser } = useAuth();
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) {
      setBookings([]);
      setLoading(false);
      return;
    }

    const unsub = firestore()
      .collection("serviceBookings")
      .where("userId", "==", firebaseUser.uid)
      .orderBy("createdAt", "desc")
      .onSnapshot(
        (snap) => {
          setBookings(snap.docs.map((d) => d.data() as ServiceBooking));
          setLoading(false);
        },
        () => setLoading(false)
      );

    return () => unsub();
  }, [firebaseUser]);

  return { bookings, loading };
}
