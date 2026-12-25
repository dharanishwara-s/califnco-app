import type { Metadata } from "next";
import "./globals.css";
import { AdminAuthProvider } from "@/components/AdminAuthProvider";

export const metadata: Metadata = {
  title: "Califnco Admin Panel",
  description: "Real-time order, dealer approval, service desk, and catalog management for Califnco Water Purifiers.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <AdminAuthProvider>{children}</AdminAuthProvider>
      </body>
    </html>
  );
}
