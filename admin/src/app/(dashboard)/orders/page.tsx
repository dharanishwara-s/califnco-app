"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { Search } from "lucide-react";
import { getClientDb } from "@/lib/firebase-client";
import { formatDateTime, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import type { Order } from "@/types";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "retail" | "bulk">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    const db = getClientDb();
    const unsub = onSnapshot(
      query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(100)),
      (snap) => {
        setOrders(snap.docs.map((d) => d.data() as Order));
      }
    );
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (typeFilter !== "all" && o.orderType !== typeFilter) return false;
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.userName.toLowerCase().includes(q) ||
        o.userEmail.toLowerCase().includes(q)
      );
    });
  }, [orders, search, typeFilter, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Real-time retail & dealer bulk orders — new orders appear automatically without refresh.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, buyer name or email…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2 pl-9 pr-3 text-sm outline-none focus:border-sky-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as "all" | "retail" | "bulk")}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm outline-none"
        >
          <option value="all">All Types</option>
          <option value="retail">Retail (Customer)</option>
          <option value="bulk">Bulk (Dealer)</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="pending_payment">Pending Payment</option>
          <option value="confirmed">Confirmed</option>
          <option value="packed">Packed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/50 text-xs uppercase text-[var(--text-muted)]">
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Buyer</th>
                <th className="px-5 py-3">Items</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Placed</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((order) => (
                <tr key={order.orderId} className="hover:bg-[var(--surface-muted)]/50">
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                    {order.orderId}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{order.userName}</p>
                    <p className="text-xs text-[var(--text-muted)]">{order.userPhone}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {order.items.reduce((sum, i) => sum + i.quantity, 0)} units ({order.items.length} SKU)
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={order.orderType} />
                  </td>
                  <td className="px-5 py-3.5 font-semibold">
                    {formatINR(order.totalAmount)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={order.paymentStatus} />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[var(--text-muted)] whitespace-nowrap">
                    {formatDateTime(order.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/orders/${order.orderId}`}
                      className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-sm text-[var(--text-muted)]">
                    No matching orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
