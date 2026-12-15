import { createContext, useContext } from "react";

export type ThemePref = "system" | "light" | "dark";
export type Theme = "light" | "dark";
export type Origin = { x: number; y: number };

export interface ThemeContextValue {
  pref: ThemePref;
  theme: Theme;
  /** Cambia la preferencia. `origin` es el punto desde donde se expande la transición. */
  setPref: (pref: ThemePref, origin?: Origin) => void;
  toggle: (origin?: Origin) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme debe usarse dentro de <ThemeProvider>");
  return ctx;
}
