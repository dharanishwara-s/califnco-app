"use client";

import React, { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { CheckCircle2, XCircle, Loader2, Building2 } from "lucide-react";
import { getClientDb } from "@/lib/firebase-client";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/utils";
import type { DealerStatus, UserProfile } from "@/types";

export default function DealersPage() {
  const { getIdToken } = useAdminAuth();
  const [dealers, setDealers] = useState<UserProfile[]>([]);
  const [tab, setTab] = useState<DealerStatus>("pending");
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const db = getClientDb();
    const unsub = onSnapshot(
      query(
        collection(db, "users"),
        where("role", "==", "dealer"),
        orderBy("createdAt", "desc")
      ),
      (snap) => {
        setDealers(snap.docs.map((d) => d.data() as UserProfile));
      }
    );
    return () => unsub();
  }, []);

  const handleReview = async (uid: string, decision: "approved" | "rejected") => {
    let reason: string | undefined;
    if (decision === "rejected") {
      const input = window.prompt("Reason for rejection (sent to dealer):", "Incomplete business verification.");
      if (input === null) return;
      reason = input.trim();
    }

    setBusyUid(uid);
    setFeedback(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/dealers/${uid}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ decision, reason }),
      });
      const json = (await res.json()) as {
        error?: string;
        notificationChannels?: { fcm: string; email: string; sms: string };
      };
      if (!res.ok) throw new Error(json.error || "Failed to update dealer.");
      const ch = json.notificationChannels;
      setFeedback(
        `Dealer marked ${decision}. Alerts → FCM: ${ch?.fcm ?? "skipped"}, Email: ${ch?.email ?? "skipped"}, SMS: ${ch?.sms ?? "skipped"}`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyUid(null);
    }
  };

  const filtered = dealers.filter((d) => d.dealerStatus === tab);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dealer Approvals</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Approve or reject dealer registrations in real time. Approved dealers unlock wholesale prices immediately.
        </p>
      </div>

      <div className="flex gap-2">
        {(["pending", "approved", "rejected"] as const).map((status) => {
          const count = dealers.filter((d) => d.dealerStatus === status).length;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setTab(status)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                tab === status
                  ? "border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
              }`}
            >
              {status.toUpperCase()} ({count})
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
          {feedback}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((dealer) => (
          <div
            key={dealer.uid}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-sky-50 p-2.5 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold">
                    {dealer.dealerProfile?.businessName || dealer.name}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">{dealer.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {dealer.email} • {dealer.phone}
                  </p>
                </div>
              </div>
              <StatusBadge status={dealer.dealerStatus} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[var(--surface-muted)]/60 p-3 text-xs">
              <div>
                <p className="text-[var(--text-muted)]">GST Number</p>
                <p className="font-medium">
                  {dealer.dealerProfile?.gstNumber || "Not provided"}
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">City</p>
                <p className="font-medium">{dealer.dealerProfile?.city || "—"}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[var(--text-muted)]">Business Address</p>
                <p className="font-medium">
                  {dealer.dealerProfile?.businessAddress || "—"}
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Expected Volume</p>
                <p className="font-medium">
                  {dealer.dealerProfile?.expectedMonthlyVolume || "—"}
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Applied</p>
                <p className="font-medium">{formatDateTime(dealer.createdAt)}</p>
              </div>
            </div>

            {dealer.dealerRejectionReason && (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                Rejection reason: {dealer.dealerRejectionReason}
              </p>
            )}

            <div className="mt-4 flex gap-2">
              {dealer.dealerStatus !== "approved" && (
                <button
                  type="button"
                  disabled={busyUid === dealer.uid}
                  onClick={() => handleReview(dealer.uid, "approved")}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {busyUid === dealer.uid ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Approve Dealer
                </button>
              )}
              {dealer.dealerStatus !== "rejected" && (
                <button
                  type="button"
                  disabled={busyUid === dealer.uid}
                  onClick={() => handleReview(dealer.uid, "rejected")}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900 dark:hover:bg-rose-950/30"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </button>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-[var(--border)] p-12 text-center text-sm text-[var(--text-muted)]">
            No {tab} dealer applications right now.
          </div>
        )}
      </div>
    </div>
  );
}
