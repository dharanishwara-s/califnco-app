"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { doc, onSnapshot } from "firebase/firestore";
import { ArrowLeft, Loader2, MapPin, Copy, Check } from "lucide-react";
import { getClientDb } from "@/lib/firebase-client";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import { formatDateTime, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import type { Order } from "@/types";

const NEXT_STATUSES = ["confirmed", "packed", "shipped", "delivered", "cancelled"] as const;

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { getIdToken } = useAdminAuth();

  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<string>("confirmed");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    const unsub = onSnapshot(doc(getClientDb(), "orders", id), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Order;
        setOrder(data);
        if (NEXT_STATUSES.includes(data.status as (typeof NEXT_STATUSES)[number])) {
          setStatus(data.status);
        }
      }
    });
    return () => unsub();
  }, [id]);

  const handleCopyId = async () => {
    if (!order) return;
    await navigator.clipboard.writeText(order.orderId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSaving(true);
    setMessage(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/orders/${order.orderId}/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, note: note.trim() || undefined }),
      });
      const json = (await res.json()) as {
        error?: string;
        notificationChannels?: { fcm: string; email: string; sms: string };
      };
      if (!res.ok) throw new Error(json.error || "Failed to update order.");
      setNote("");
      const ch = json.notificationChannels;
      setMessage(
        ch
          ? `Updated! Alerts → FCM: ${ch.fcm}, Email: ${ch.email}, SMS: ${ch.sms}`
          : "Order status updated."
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  if (!order) {
    return (
      <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading order {id}…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/orders"
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Orders
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-2xl font-bold tracking-tight">
              {order.orderId}
            </h1>
            <button
              type="button"
              onClick={handleCopyId}
              className="rounded-lg border border-[var(--border)] p-1.5 hover:bg-[var(--surface-muted)]"
              title="Copy Order ID"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </button>
            <StatusBadge status={order.orderType} />
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Placed {formatDateTime(order.createdAt)} • Razorpay Order:{" "}
            <code>{order.razorpayOrderId}</code>
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Items */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="mb-4 text-sm font-semibold">Line Items</h2>
            <div className="divide-y divide-[var(--border)]">
              {order.items.map((item) => (
                <div key={item.productId} className="flex items-center gap-4 py-3">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-14 w-14 rounded-xl border border-[var(--border)] object-cover"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-[var(--surface-muted)]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      SKU: {item.sku} • {formatINR(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-sm">{formatINR(item.lineTotal)}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1.5 border-t border-[var(--border)] pt-4 text-sm">
              <div className="flex justify-between text-[var(--text-muted)]">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Referral Discount</span>
                  <span>-{formatINR(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--text-muted)]">
                <span>Delivery</span>
                <span>{order.deliveryFee === 0 ? "FREE" : formatINR(order.deliveryFee)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2 text-base font-bold">
                <span>Total (Server-Verified)</span>
                <span>{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Status History */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="mb-4 text-sm font-semibold">Status Timeline</h2>
            <ol className="space-y-3">
              {(order.statusHistory || []).map((entry, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm">
                  <StatusBadge status={entry.status} />
                  <div>
                    <p>{entry.note || "Status changed"}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {formatDateTime(entry.at)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Right rail */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="mb-3 text-sm font-semibold">Update Fulfillment Status</h2>
            <form onSubmit={handleUpdateStatus} className="space-y-3">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none"
              >
                {NEXT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.toUpperCase()}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note sent to buyer via push/email/SMS…"
                className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none"
              />
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save & Notify Buyer
              </button>
              {message && (
                <p className="text-xs text-sky-700 dark:text-sky-300">{message}</p>
              )}
            </form>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm space-y-2">
            <h2 className="font-semibold">Payment & Buyer</h2>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Payment Status</span>
              <StatusBadge status={order.paymentStatus} />
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Razorpay Payment ID:{" "}
              <code className="font-semibold text-[var(--text)]">
                {order.razorpayPaymentId || "—"}
              </code>
            </p>
            <p className="pt-2 font-medium">{order.userName}</p>
            <p className="text-xs text-[var(--text-muted)]">{order.userEmail}</p>
            <p className="text-xs text-[var(--text-muted)]">{order.userPhone}</p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm space-y-1">
            <h2 className="flex items-center gap-1.5 font-semibold mb-2">
              <MapPin className="h-4 w-4 text-sky-500" /> Delivery Address
            </h2>
            <p className="font-medium">{order.deliveryAddress.label}</p>
            <p className="text-xs text-[var(--text-muted)]">
              {order.deliveryAddress.line1}
              {order.deliveryAddress.line2 ? `, ${order.deliveryAddress.line2}` : ""}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {order.deliveryAddress.city}, {order.deliveryAddress.state} -{" "}
              {order.deliveryAddress.pincode}
            </p>
            <p className="text-[11px] font-mono text-[var(--text-muted)] pt-1">
              {order.deliveryAddress.lat.toFixed(5)}, {order.deliveryAddress.lng.toFixed(5)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
