// Theme provider — reads/writes preferred mode into storage.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";

import { storage } from "@/src/utils/storage";

import { PALETTES, ThemeMode, ThemePalette } from "./colors";

const THEME_KEY = "arcadia:themeMode";
const THEME_PREF_KEY = "arcadia:themePreference"; // "system" | "dark" | "light"

type Preference = "system" | ThemeMode;

interface ThemeCtx {
  mode: ThemeMode;
  palette: ThemePalette;
  preference: Preference;
  setPreference: (p: Preference) => void;
  toggleMode: () => void;
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<Preference>("dark");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      const stored = await storage.getItem(THEME_PREF_KEY, "dark");
      if (stored === "system" || stored === "dark" || stored === "light") {
        setPreferenceState(stored);
      }
      setHydrated(true);
    })();
  }, []);

  const mode: ThemeMode = useMemo(() => {
    if (preference === "system") return systemScheme === "light" ? "light" : "dark";
    return preference;
  }, [preference, systemScheme]);

  const setPreference = useCallback((p: Preference) => {
    setPreferenceState(p);
    storage.setItem(THEME_PREF_KEY, p);
    storage.setItem(THEME_KEY, p === "system" ? "dark" : p);
  }, []);

  const toggleMode = useCallback(() => {
    setPreference(mode === "dark" ? "light" : "dark");
  }, [mode, setPreference]);

  const value = useMemo<ThemeCtx>(
    () => ({ mode, palette: PALETTES[mode], preference, setPreference, toggleMode }),
    [mode, preference, setPreference, toggleMode],
  );

  if (!hydrated) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
