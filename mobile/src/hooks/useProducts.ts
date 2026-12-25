import { useEffect, useState } from "react";
import firestore from "@react-native-firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import type { Product } from "@/types";

export function useProducts() {
  const { isApprovedDealer } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let pricingMap: Record<
      string,
      { wholesalePrice: number; minOrderQty: number; bulkTiers: { minQty: number; unitPrice: number }[] }
    > = {};
    let baseProducts: Product[] = [];

    const emit = () => {
      const merged = baseProducts.map((p) => {
        const dp = pricingMap[p.id];
        return dp
          ? {
              ...p,
              wholesalePrice: dp.wholesalePrice,
              minOrderQty: dp.minOrderQty,
              bulkTiers: dp.bulkTiers,
            }
          : p;
      });
      merged.sort((a, b) => a.sku.localeCompare(b.sku));
      setProducts(merged);
      setLoading(false);
    };

    const unsubProducts = firestore()
      .collection("products")
      .where("isActive", "==", true)
      .onSnapshot(
        (snap) => {
          baseProducts = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Product, "id">),
          }));
          emit();
        },
        () => setLoading(false)
      );

    let unsubPricing: (() => void) | null = null;
    if (isApprovedDealer) {
      unsubPricing = firestore()
        .collection("dealerPricing")
        .onSnapshot((snap) => {
          pricingMap = {};
          snap.docs.forEach((d) => {
            const data = d.data() as {
              wholesalePrice: number;
              minOrderQty: number;
              bulkTiers: { minQty: number; unitPrice: number }[];
            };
            pricingMap[d.id] = data;
          });
          emit();
        });
    }

    return () => {
      unsubProducts();
      if (unsubPricing) unsubPricing();
    };
  }, [isApprovedDealer]);

  return { products, loading };
}
