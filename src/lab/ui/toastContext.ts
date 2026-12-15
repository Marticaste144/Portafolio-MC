import { createContext, useContext } from "react";

export interface Toast {
  id: number;
  title: string;
  description?: string;
  tone?: "ok" | "danger" | "info";
  action?: { label: string; onClick: () => void };
}

export const ToastCtx = createContext<{ push: (t: Omit<Toast, "id">) => void } | null>(null);

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast debe usarse dentro de <ToastProvider>");
  return ctx.push;
}
