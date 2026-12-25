"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Droplets,
  LayoutDashboard,
  ShoppingBag,
  Users,
  Wrench,
  Package,
  LogOut,
  Moon,
  Sun,
  Loader2,
} from "lucide-react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import { getClientDb } from "@/lib/firebase-client";
import { LiveIndicator } from "@/components/LiveIndicator";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/orders", label: "Orders", icon: ShoppingBag, badgeKey: "orders" as const },
  { href: "/dealers", label: "Dealers", icon: Users, badgeKey: "dealers" as const },
  { href: "/service-desk", label: "Service Desk", icon: Wrench, badgeKey: "service" as const },
  { href: "/products", label: "Products", icon: Package },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { firebaseUser, profile, loading, isAdmin, logout } = useAdminAuth();

  const [dark, setDark] = useState(false);
  const [badges, setBadges] = useState({ orders: 0, dealers: 0, service: 0 });

  useEffect(() => {
    const saved = localStorage.getItem("califnco-admin-theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("califnco-admin-theme", next ? "dark" : "light");
  };

  useEffect(() => {
    if (!loading && (!firebaseUser || !isAdmin)) {
      router.replace("/login");
    }
  }, [loading, firebaseUser, isAdmin, router]);

  useEffect(() => {
    if (!isAdmin) return;
    const db = getClientDb();

    const unsubOrders = onSnapshot(
      query(collection(db, "orders"), where("status", "==", "confirmed")),
      (snap) => setBadges((b) => ({ ...b, orders: snap.size }))
    );
    const unsubDealers = onSnapshot(
      query(
        collection(db, "users"),
        where("role", "==", "dealer"),
        where("dealerStatus", "==", "pending")
      ),
      (snap) => setBadges((b) => ({ ...b, dealers: snap.size }))
    );
    const unsubService = onSnapshot(
      query(collection(db, "serviceBookings"), where("status", "==", "requested")),
      (snap) => setBadges((b) => ({ ...b, service: snap.size }))
    );

    return () => {
      unsubOrders();
      unsubDealers();
      unsubService();
    };
  }, [isAdmin]);

  if (loading || !firebaseUser || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
          Loading admin console…
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      {/* Sidebar */}
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white">
            <Droplets className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">Califnco Admin</p>
            <p className="text-[11px] text-[var(--text-muted)]">Live Operations</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ href, label, icon: Icon, badgeKey }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            const count = badgeKey ? badges[badgeKey] : 0;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {count > 0 && (
                  <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[11px] font-bold text-white">
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border)] p-4">
          <div className="mb-3 rounded-xl bg-[var(--surface-muted)] p-3">
            <p className="truncate text-xs font-semibold">{profile?.name}</p>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              {profile?.email}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium hover:bg-[var(--surface-muted)]"
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {dark ? "Light" : "Dark"}
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/90 px-6 py-3.5 backdrop-blur">
          <div className="text-xs text-[var(--text-muted)]">
            Project: <code className="font-semibold">califnco-app-ea210</code>
          </div>
          <LiveIndicator />
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
