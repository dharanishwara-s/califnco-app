export interface ThemePalette {
  mode: "light" | "dark";
  bg: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  brand: string;
  brandSoft: string;
  brandText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  wholesale: string;
  wholesaleSoft: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: "light",
  bg: "#f4f7fb",
  surface: "#ffffff",
  surfaceMuted: "#edf2f7",
  border: "#d8e2ee",
  text: "#0f172a",
  textMuted: "#52637a",
  brand: "#0284c7",
  brandSoft: "#e0f2fe",
  brandText: "#ffffff",
  success: "#15803d",
  successSoft: "#dcfce7",
  warning: "#b45309",
  warningSoft: "#fef3c7",
  danger: "#b91c1c",
  dangerSoft: "#fee2e2",
  wholesale: "#6d28d9",
  wholesaleSoft: "#ede9fe",
};

export const DARK_THEME: ThemePalette = {
  mode: "dark",
  bg: "#08111f",
  surface: "#101e33",
  surfaceMuted: "#172942",
  border: "#253a57",
  text: "#f1f5f9",
  textMuted: "#94a3b8",
  brand: "#38bdf8",
  brandSoft: "#0c2d48",
  brandText: "#062033",
  success: "#4ade80",
  successSoft: "#0f2e1e",
  warning: "#fbbf24",
  warningSoft: "#332509",
  danger: "#f87171",
  dangerSoft: "#351418",
  wholesale: "#c4b5fd",
  wholesaleSoft: "#261746",
};
