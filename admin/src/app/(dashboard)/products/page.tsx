"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { Search, Save, X } from "lucide-react";
import { getClientDb } from "@/lib/firebase-client";
import { formatINR } from "@/lib/utils";
import type { DealerPricing, Product } from "@/types";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [pricingMap, setPricingMap] = useState<Record<string, DealerPricing>>({});
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [editing, setEditing] = useState<Product | null>(null);
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [stock, setStock] = useState("");
  const [moq, setMoq] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const db = getClientDb();
    const unsubP = onSnapshot(collection(db, "products"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, "id">) }));
      list.sort((a, b) => a.sku.localeCompare(b.sku));
      setProducts(list);
    });
    const unsubD = onSnapshot(collection(db, "dealerPricing"), (snap) => {
      const map: Record<string, DealerPricing> = {};
      snap.docs.forEach((d) => {
        map[d.id] = d.data() as DealerPricing;
      });
      setPricingMap(map);
    });
    return () => {
      unsubP();
      unsubD();
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
  }, [products, search, category]);

  const startEdit = (p: Product) => {
    const dp = pricingMap[p.id];
    setEditing(p);
    setRetailPrice(String(p.retailPrice));
    setStock(String(p.stock));
    setWholesalePrice(dp ? String(dp.wholesalePrice) : "");
    setMoq(dp ? String(dp.minOrderQty) : "5");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const db = getClientDb();
      const nextStock = Math.max(0, Number(stock));
      await updateDoc(doc(db, "products", editing.id), {
        retailPrice: Number(retailPrice),
        stock: nextStock,
        inStock: nextStock > 0,
        updatedAt: serverTimestamp(),
      });
      if (wholesalePrice) {
        await updateDoc(doc(db, "dealerPricing", editing.id), {
          wholesalePrice: Number(wholesalePrice),
          minOrderQty: Math.max(1, Number(moq)),
          updatedAt: serverTimestamp(),
        });
      }
      setEditing(null);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Catalog ({products.length} items)</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Manage retail prices, dealer wholesale pricing (restricted collection), and live stock.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SKU or product name…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 pl-9 pr-3 text-sm outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm outline-none"
        >
          <option value="all">All Categories</option>
          <option value="purifiers">Purifiers</option>
          <option value="dispensers">Dispensers</option>
          <option value="pumps">Pumps</option>
          <option value="filters">Filters</option>
          <option value="spares">Spares</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/50 text-xs uppercase text-[var(--text-muted)]">
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Retail</th>
                <th className="px-5 py-3">Wholesale</th>
                <th className="px-5 py-3">MOQ</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((p) => {
                const dp = pricingMap[p.id];
                return (
                  <tr key={p.id} className="hover:bg-[var(--surface-muted)]/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-10 w-10 rounded-lg border border-[var(--border)] object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-lg bg-[var(--surface-muted)]" />
                        )}
                        <div>
                          <p className="font-medium text-sm">{p.name}</p>
                          <p className="font-mono text-[11px] text-[var(--text-muted)]">
                            {p.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 capitalize text-xs">{p.category}</td>
                    <td className="px-5 py-3 font-semibold">{formatINR(p.retailPrice)}</td>
                    <td className="px-5 py-3 font-semibold text-violet-600 dark:text-violet-400">
                      {dp ? formatINR(dp.wholesalePrice) : "—"}
                    </td>
                    <td className="px-5 py-3 text-xs">{dp ? `${dp.minOrderQty}u` : "—"}</td>
                    <td className="px-5 py-3 text-xs">
                      <span
                        className={
                          p.stock < 10
                            ? "font-semibold text-rose-600"
                            : "text-[var(--text-muted)]"
                        }
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-[var(--text-muted)]">
                    No products found. Run <code>npm run seed:products</code> to populate all 52 items.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-base">Edit {editing.sku}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Retail Price (₹)</label>
                <input
                  type="number"
                  required
                  value={retailPrice}
                  onChange={(e) => setRetailPrice(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Dealer Wholesale Price (₹)</label>
                <input
                  type="number"
                  required
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">MOQ (Units)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={moq}
                    onChange={(e) => setMoq(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Stock Qty</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  <Save className="h-3.5 w-3.5" /> Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
