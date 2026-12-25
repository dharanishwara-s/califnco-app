import crypto from "crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode(length = 5): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[bytes[i]! % ALPHABET.length];
  }
  return out;
}

function todayStamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

export function generateOrderId(): string {
  return `ORD-${todayStamp()}-${randomCode(4)}`;
}

export function generateServiceBookingId(): string {
  return `SRV-${todayStamp()}-${randomCode(4)}`;
}

export function generateReferralCode(): string {
  return `CAL-${randomCode(5)}`;
}
