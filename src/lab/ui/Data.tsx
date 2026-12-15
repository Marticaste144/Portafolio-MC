import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { Tooltip } from "./Overlays";

/* ---------------- Visibilidad de importes ---------------- */
const KEY = "mc-amounts-hidden";
const AmountCtx = createContext<{ hidden: boolean; toggle: () => void }>({ hidden: false, toggle: () => {} });

export function AmountVisibilityProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  });
  const toggle = useCallback(() => setHidden((h) => !h), []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, hidden ? "1" : "0");
    } catch {
      /* sin persistencia */
    }
  }, [hidden]);
  return <AmountCtx.Provider value={{ hidden, toggle }}>{children}</AmountCtx.Provider>;
}

export const useAmountVisibility = () => useContext(AmountCtx);

/** Interruptor para ocultar importes (útil al compartir pantalla o en lugares públicos). */
export function AmountToggle({ compact }: { compact?: boolean }) {
  const { hidden, toggle } = useAmountVisibility();
  const label = hidden ? "Mostrar importes" : "Ocultar importes";
  const btn = (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={hidden}
      aria-label={compact ? label : undefined}
      className={`btn btn--ghost btn--sm ${compact ? "btn--icon" : ""}`}
    >
      <Icon name={hidden ? "eyeOff" : "eye"} size={16} />
      {!compact && label}
    </button>
  );
  return compact ? <Tooltip content={label}>{btn}</Tooltip> : btn;
}

type Currency = "ARS" | "USD";
const fmt = {
  ARS: new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }),
  USD: new Intl.NumberFormat("es-AR", { style: "currency", currency: "USD", currencyDisplay: "code", maximumFractionDigits: 0 }),
};

/**
 * Importe con moneda explícita. Nunca suma monedas distintas: cada valor
 * declara la suya. Oculto, conserva la moneda y un ancho estable.
 */
export function Amount({ value, currency = "ARS", className = "" }: { value: number; currency?: Currency; className?: string }) {
  const { hidden } = useAmountVisibility();
  const text = fmt[currency].format(value);
  if (hidden) {
    return (
      <span className={`tnum ${className}`} aria-label={`Importe oculto en ${currency === "ARS" ? "pesos" : "dólares"}`}>
        <span aria-hidden>{currency === "ARS" ? "$" : "USD"} ••••••</span>
      </span>
    );
  }
  return <span className={`tnum ${className}`}>{text}</span>;
}

/* ---------------- Métrica ---------------- */
interface MetricProps {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  emphasis?: boolean;
}

/** Métrica sobria: etiqueta, valor, una línea de contexto. Sin gráficos decorativos. */
export function Metric({ label, value, detail, emphasis }: MetricProps) {
  return (
    <div className="min-w-0">
      <p className="t-caption flex items-center gap-1.5">
        {emphasis && <span className="size-1.5 rounded-[1.5px] bg-brand" aria-hidden />}
        {label}
      </p>
      <p className="mt-1.5 truncate text-[1.625rem] leading-tight font-semibold tracking-[-0.02em] text-fg tnum">{value}</p>
      {detail && <p className="t-caption mt-1">{detail}</p>}
    </div>
  );
}
