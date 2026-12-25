import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "califnco-admin-api",
    projectId: process.env.FIREBASE_PROJECT_ID || "califnco-app-ea210",
    timestamp: new Date().toISOString(),
  });
}
