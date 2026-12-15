import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { ThemeContext, type Theme, type ThemePref } from "./themeContext";

const THEME_KEY = "mc-theme";
const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function readPref(): ThemePref {
  const v = document.documentElement.dataset.themePref;
  return v === "light" || v === "dark" ? v : "system";
}

function resolve(pref: ThemePref): Theme {
  if (pref === "system") return media().matches ? "dark" : "light";
  return pref;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Aplica el tema al <html> con la mejor transición disponible. */
function applyTheme(next: Theme, commit: () => void, origin?: { x: number; y: number }, mode: "reveal" | "fade" = "reveal") {
  const root = document.documentElement;
  const write = () => {
    root.dataset.theme = next;
    commit();
  };

  if (root.dataset.theme === next || prefersReducedMotion()) {
    flushSync(write);
    return;
  }

  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (mode === "reveal" && typeof doc.startViewTransition === "function" && document.visibilityState === "visible") {
    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 0;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${r}px`);
    doc.startViewTransition(() => flushSync(write));
    return;
  }

  // Respaldo: fundido de colores corto
  root.classList.add("mc-theme-fade");
  flushSync(write);
  window.setTimeout(() => root.classList.remove("mc-theme-fade"), 320);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>(readPref);
  const [theme, setTheme] = useState<Theme>(() => resolve(readPref()));

  // Seguir al sistema operativo mientras la preferencia sea "system"
  useEffect(() => {
    if (pref !== "system") return;
    const mq = media();
    const onChange = () => {
      const next = mq.matches ? "dark" : "light";
      // Cambio del sistema: sin punto de origen, fundido simple
      applyTheme(next, () => setTheme(next), undefined, "fade");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [pref]);

  const setPref = useCallback((next: ThemePref, origin?: { x: number; y: number }) => {
    try {
      if (next === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      /* almacenamiento bloqueado: la elección vale solo para esta visita */
    }
    document.documentElement.dataset.themePref = next;
    const resolved = resolve(next);
    applyTheme(resolved, () => {
      setPrefState(next);
      setTheme(resolved);
    }, origin);
  }, []);

  const toggle = useCallback(
    (origin?: { x: number; y: number }) => setPref(theme === "dark" ? "light" : "dark", origin),
    [setPref, theme],
  );

  const value = useMemo(
    () => ({ pref, theme, setPref, toggle }),
    [pref, theme, setPref, toggle],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

