// Central design tokens (from design_guidelines.json).

export type ThemeMode = "dark" | "light";

export interface ThemePalette {
  background: string;
  surfaceBase: string;
  surfaceElevated: string;
  surfaceGlass: string;
  surfaceGlassBorder: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  accentPrimary: string;
  accentSecondary: string;
  success: string;
  warning: string;
  error: string;
  coinGold: string;
  overlay: string;
}

export const PALETTES: Record<ThemeMode, ThemePalette> = {
  dark: {
    background: "#05050A",
    surfaceBase: "#0A0A12",
    surfaceElevated: "#12121E",
    surfaceGlass: "rgba(255, 255, 255, 0.05)",
    surfaceGlassBorder: "rgba(255, 255, 255, 0.10)",
    textPrimary: "#FFFFFF",
    textSecondary: "#A0A0AB",
    textTertiary: "#6B6B78",
    accentPrimary: "#FF2E63",
    accentSecondary: "#08D9D6",
    success: "#00E676",
    warning: "#FFEA00",
    error: "#FF1744",
    coinGold: "#FFD700",
    overlay: "rgba(0,0,0,0.6)",
  },
  light: {
    background: "#F5F5F7",
    surfaceBase: "#FFFFFF",
    surfaceElevated: "#FAFAFC",
    surfaceGlass: "rgba(0, 0, 0, 0.04)",
    surfaceGlassBorder: "rgba(0, 0, 0, 0.10)",
    textPrimary: "#05050A",
    textSecondary: "#4A4A52",
    textTertiary: "#8A8A93",
    accentPrimary: "#FF2E63",
    accentSecondary: "#08D9D6",
    success: "#00C853",
    warning: "#FFAB00",
    error: "#D50000",
    coinGold: "#F5A100",
    overlay: "rgba(0,0,0,0.35)",
  },
};

export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const RADIUS = { sm: 8, md: 16, lg: 24, xl: 32, pill: 999 };
