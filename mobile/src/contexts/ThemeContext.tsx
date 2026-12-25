import React, { createContext, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DARK_THEME, LIGHT_THEME, type ThemePalette } from "@/theme/colors";

type ModePreference = "system" | "light" | "dark";

interface ThemeContextValue {
  theme: ThemePalette;
  isDark: boolean;
  preference: ModePreference;
  setPreference: (pref: ModePreference) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const STORAGE_KEY = "califnco-theme-preference";
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [preference, setPrefState] = useState<ModePreference>("system");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((val) => {
      if (val === "light" || val === "dark" || val === "system") {
        setPrefState(val);
      }
    });
  }, []);

  const setPreference = async (pref: ModePreference) => {
    setPrefState(pref);
    await AsyncStorage.setItem(STORAGE_KEY, pref);
  };

  const isDark =
    preference === "dark" || (preference === "system" && system === "dark");

  const toggleTheme = async () => {
    await setPreference(isDark ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: isDark ? DARK_THEME : LIGHT_THEME,
        isDark,
        preference,
        setPreference,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider.");
  return ctx;
}
