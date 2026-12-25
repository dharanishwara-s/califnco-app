import Constants from "expo-constants";

export interface GeocodedResult {
  formatted: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  lng: number;
}

function getGeoapifyKey(): string {
  return (
    (Constants.expoConfig?.extra?.geoapifyKey as string | undefined) ||
    process.env.EXPO_PUBLIC_GEOAPIFY_KEY ||
    ""
  ).trim();
}

interface GeoapifyFeature {
  properties: {
    formatted?: string;
    address_line1?: string;
    address_line2?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
    lat?: number;
    lon?: number;
  };
}

function mapFeature(f: GeoapifyFeature): GeocodedResult | null {
  const pr = f.properties;
  if (typeof pr.lat !== "number" || typeof pr.lon !== "number") return null;
  return {
    formatted: pr.formatted || `${pr.address_line1 || ""}, ${pr.city || ""}`.trim(),
    line1: pr.address_line1 || pr.formatted?.split(",")[0] || "Selected location",
    city: pr.city || pr.county || "Chennai",
    state: pr.state || "Tamil Nadu",
    pincode: (pr.postcode || "600015").replace(/\D/g, "").slice(0, 6).padEnd(6, "0"),
    lat: pr.lat,
    lng: pr.lon,
  };
}

export async function searchAddressGeoapify(query: string): Promise<GeocodedResult[]> {
  const key = getGeoapifyKey();
  const trimmed = query.trim();
  if (!key || trimmed.length < 3) return [];

  const url =
    `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(trimmed)}` +
    `&filter=countrycode:in&limit=5&apiKey=${encodeURIComponent(key)}`;

  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as { features?: GeoapifyFeature[] };
  return (data.features || [])
    .map(mapFeature)
    .filter((item): item is GeocodedResult => item !== null);
}

export async function reverseGeocodeGeoapify(
  lat: number,
  lng: number
): Promise<GeocodedResult | null> {
  const key = getGeoapifyKey();
  if (!key) return null;

  const url =
    `https://api.geoapify.com/v1/geocode/reverse?lat=${encodeURIComponent(String(lat))}` +
    `&lon=${encodeURIComponent(String(lng))}&apiKey=${encodeURIComponent(key)}`;

  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as { features?: GeoapifyFeature[] };
  const first = data.features?.[0];
  return first ? mapFeature(first) : null;
}

export function hasGeoapifyKey(): boolean {
  return getGeoapifyKey().length > 0;
}
