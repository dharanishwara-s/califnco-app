import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "./firebase-admin";
import type { UserProfile } from "@/types";

export interface AuthenticatedContext {
  uid: string;
  email: string;
  profile: UserProfile;
}

export async function requireAuth(
  req: NextRequest
): Promise<{ ctx: AuthenticatedContext } | { error: NextResponse }> {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return {
      error: NextResponse.json(
        { error: "Missing or malformed Authorization header." },
        { status: 401 }
      ),
    };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return {
      error: NextResponse.json({ error: "Empty bearer token." }, { status: 401 }),
    };
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    const userSnap = await getAdminDb().collection("users").doc(decoded.uid).get();

    if (!userSnap.exists) {
      return {
        error: NextResponse.json(
          { error: "User profile not found in Firestore." },
          { status: 404 }
        ),
      };
    }

    const profile = userSnap.data() as UserProfile;
    return {
      ctx: {
        uid: decoded.uid,
        email: decoded.email || profile.email,
        profile,
      },
    };
  } catch (err) {
    console.error("[auth-guard] token verification failed:", err);
    return {
      error: NextResponse.json(
        { error: "Invalid or expired Firebase ID token." },
        { status: 401 }
      ),
    };
  }
}

export async function requireAdmin(
  req: NextRequest
): Promise<{ ctx: AuthenticatedContext } | { error: NextResponse }> {
  const result = await requireAuth(req);
  if ("error" in result) return result;

  if (result.ctx.profile.role !== "admin") {
    return {
      error: NextResponse.json(
        { error: "Admin privileges required." },
        { status: 403 }
      ),
    };
  }

  return result;
}
