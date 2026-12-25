"use client";

import React, { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { Loader2, Wrench, X } from "lucide-react";
import { getClientDb } from "@/lib/firebase-client";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/utils";
import type { ServiceBooking, ServiceStatus } from "@/types";

export default function ServiceDeskPage() {
  const { getIdToken } = useAdminAuth();
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [editing, setEditing] = useState<ServiceBooking | null>(null);
  const [status, setStatus] = useState<ServiceStatus>("scheduled");
  const [technician, setTechnician] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const db = getClientDb();
    const unsub = onSnapshot(
      query(collection(db, "serviceBookings"), orderBy("createdAt", "desc")),
      (snap) => {
        setBookings(snap.docs.map((d) => d.data() as ServiceBooking));
      }
    );
    return () => unsub();
  }, []);

  const openEditor = (booking: ServiceBooking) => {
    setEditing(booking);
    setStatus(booking.status);
    setTechnician(booking.assignedTechnician || "");
    setNotes(booking.adminNotes || "");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/service-bookings/${editing.bookingId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          assignedTechnician: technician.trim() || null,
          adminNotes: notes.trim() || null,
        }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        throw new Error(j.error || "Update failed.");
      }
      setEditing(null);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Failed to update booking.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Service Desk</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Real-time installation, repair, AMC, filter replacement, and TDS check requests.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/50 text-xs uppercase text-[var(--text-muted)]">
                <th className="px-5 py-3">Ticket ID</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Service / Product</th>
                <th className="px-5 py-3">Preferred Slot</th>
                <th className="px-5 py-3">Technician</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {bookings.map((b) => (
                <tr key={b.bookingId} className="hover:bg-[var(--surface-muted)]/50">
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                    {b.bookingId}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{b.userName}</p>
                    <p className="text-xs text-[var(--text-muted)]">{b.userPhone}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium capitalize">
                      {b.serviceType.replace(/_/g, " ")}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">{b.productName}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    <p className="font-medium">{b.preferredDate}</p>
                    <p className="capitalize text-[var(--text-muted)]">{b.preferredSlot}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {b.assignedTechnician || "Unassigned"}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[var(--text-muted)] whitespace-nowrap">
                    {formatDateTime(b.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEditor(b)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                    >
                      <Wrench className="h-3 w-3" /> Update
                    </button>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-[var(--text-muted)]">
                    No service bookings yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-mono text-base font-bold">{editing.bookingId}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mb-4 rounded-xl bg-[var(--surface-muted)] p-3 text-xs space-y-1">
              <p>
                <strong>Issue:</strong> {editing.issueDescription}
              </p>
              <p>
                <strong>Address:</strong> {editing.address.line1}, {editing.address.city} -{" "}
                {editing.address.pincode}
              </p>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ServiceStatus)}
                  className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
                >
                  <option value="requested">Requested</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Assigned Technician
                </label>
                <input
                  value={technician}
                  onChange={(e) => setTechnician(e.target.value)}
                  placeholder="e.g. Karthik S. (+91 98400 12345)"
                  className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Admin Notes</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Visit confirmation or spare notes…"
                  className="w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm"
                />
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save & Notify
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
