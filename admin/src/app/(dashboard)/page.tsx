"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import {
  IndianRupee,
  ShoppingBag,
  Users,
  Wrench,
  ArrowRight,
} from "lucide-react";
import { getClientDb } from "@/lib/firebase-client";
import { formatDateTime, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import type { Order } from "@/types";

export default function OverviewPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pendingDealers, setPendingDealers] = useState(0);
  const [openServices, setOpenServices] = useState(0);
  const [revenue, setRevenue] = useState(0);

  useEffect(() => {
    const db = getClientDb();

    const unsubOrders = onSnapshot(
      query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Order);
        setOrders(list);
        setRevenue(
          list
            .filter((o) => o.paymentStatus === "paid")
            .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0)
        );
      }
    );

    const unsubDealers = onSnapshot(
      query(
        collection(db, "users"),
        where("role", "==", "dealer"),
        where("dealerStatus", "==", "pending")
      ),
      (snap) => setPendingDealers(snap.size)
    );

    const unsubServices = onSnapshot(
      query(
        collection(db, "serviceBookings"),
        where("status", "in", ["requested", "scheduled", "in_progress"])
      ),
      (snap) => setOpenServices(snap.size)
    );

    return () => {
      unsubOrders();
      unsubDealers();
      unsubServices();
    };
  }, []);

  const cards = [
    {
      title: "Paid Revenue",
      value: formatINR(revenue),
      sub: `${orders.filter((o) => o.paymentStatus === "paid").length} paid orders`,
      icon: IndianRupee,
      href: "/orders",
      color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300",
    },
    {
      title: "Recent Orders",
      value: String(orders.length),
      sub: `${orders.filter((o) => o.orderType === "bulk").length} dealer bulk orders`,
      icon: ShoppingBag,
      href: "/orders",
      color: "text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-300",
    },
    {
      title: "Pending Dealers",
      value: String(pendingDealers),
      sub: "Awaiting approval",
      icon: Users,
      href: "/dealers",
      color: "text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-300",
    },
    {
      title: "Open Service Tickets",
      value: String(openServices),
      sub: "Install, repair & AMC",
      icon: Wrench,
      href: "/service-desk",
      color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-300",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Operations Overview</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Live snapshot synced directly from Cloud Firestore. Changes appear without refreshing.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs transition hover:border-sky-400"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {card.title}
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight">{card.value}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{card.sub}</p>
              </div>
              <div className={`rounded-xl p-2.5 ${card.color}`}>
                <card.icon className="h-5 w-5" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-base font-semibold">Latest Orders (Live)</h2>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--text-muted)]">
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Buyer</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {orders.slice(0, 8).map((order) => (
                <tr
                  key={order.orderId}
                  className="hover:bg-[var(--surface-muted)]/60 transition"
                >
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                    <Link href={`/orders/${order.orderId}`} className="hover:underline">
                      {order.orderId}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{order.userName}</p>
                    <p className="text-xs text-[var(--text-muted)]">{order.userEmail}</p>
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
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-[var(--text-muted)]"
                  >
                    No orders yet. Orders placed from the mobile app will appear here instantly.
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
