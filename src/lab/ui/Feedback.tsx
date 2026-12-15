import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ToastCtx, type Toast } from "./toastContext";
import { dur, ease } from "../motion";
import { Icon, type IconName } from "./Icon";

/* ---------------- Badge ---------------- */
export type Tone = "neutral" | "brand" | "ok" | "warn" | "danger" | "info";

export function Badge({ tone = "neutral", plain, children }: { tone?: Tone; plain?: boolean; children: ReactNode }) {
  return <span className={`badge ${tone === "neutral" ? "" : `badge--${tone}`} ${plain ? "badge--plain" : ""}`}>{children}</span>;
}

/* ---------------- Carga ---------------- */
/**
 * Indicador de carga de MC: tres cuadrados como el punto del logo. Se usa en
 * línea, junto a un texto que dice qué está pasando (nunca solo).
 */
export function DotLoader({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} role={label ? "status" : undefined}>
      <span className="mc-loader" aria-hidden>
        <span />
        <span />
        <span />
      </span>
      {label && <span>{label}</span>}
    </span>
  );
}

/* ---------------- Stepper / progreso ---------------- */
interface StepperProps {
  steps: string[];
  current: number;
  /** Último paso recorrido; los anteriores a él se muestran completos aunque se vuelva atrás. */
  reached?: number;
  onStepClick?: (index: number) => void;
}

/**
 * Indicador de pasos. El paso actual se marca con el punto cuadrado MC;
 * los completos muestran un tilde y se pueden revisitar.
 */
export function Stepper({ steps, current, reached = current, onStepClick }: StepperProps) {
  const progress = steps.length > 1 ? current / (steps.length - 1) : 1;
  return (
    <nav aria-label="Progreso">
      <p className="t-caption mb-3 sm:hidden">
        Paso {current + 1} de {steps.length}: <span className="font-medium text-fg">{steps[current]}</span>
      </p>
      <div className="relative">
        <div className="absolute top-[11px] right-3 left-3 h-[2px] rounded-full bg-hairline" aria-hidden>
          <div
            className="h-full origin-left rounded-full bg-brand"
            style={{ transform: `scaleX(${progress})`, transition: `transform ${dur.slow}s cubic-bezier(${ease.inOut.join(",")})` }}
          />
        </div>
        <ol className="relative flex justify-between">
          {steps.map((s, i) => {
            // Completo: anterior al actual, o ya recorrido (por ejemplo, al editar desde el resumen)
            const done = i !== current && i <= Math.max(current, reached);
            const active = i === current;
            const clickable = done && onStepClick;
            const Marker = (
              <span
                className={`grid size-6 place-items-center rounded-[7px] transition-[background-color,box-shadow,transform] duration-200 ${
                  active
                    ? "scale-110 bg-brand text-on-brand shadow-[0_0_0_4px_var(--mc-canvas),0_4px_10px_-2px_rgb(124_58_237/0.5)]"
                    : done
                      ? "bg-fg text-canvas shadow-[0_0_0_4px_var(--mc-canvas)]"
                      : "bg-raised text-fg-3 shadow-[0_0_0_4px_var(--mc-canvas),inset_0_0_0_1.5px_var(--mc-hairline-strong)]"
                }`}
              >
                {done ? <Icon name="check" size={14} /> : active ? <span className="size-2 rounded-[2px] bg-on-brand" /> : null}
              </span>
            );
            return (
              <li key={s} className="flex flex-col items-center gap-2" aria-current={active ? "step" : undefined}>
                {clickable ? (
                  <button type="button" onClick={() => onStepClick(i)} className="press rounded-[7px]" aria-label={`Ir a ${s}`}>
                    {Marker}
                  </button>
                ) : (
                  Marker
                )}
                <span className={`hidden text-[0.8125rem] whitespace-nowrap sm:block ${active ? "font-medium text-fg" : "text-fg-3"}`}>{s}</span>
                <span className="sr-only">{done ? "(completo)" : active ? "(actual)" : "(pendiente)"}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

/* ---------------- Notificaciones (toasts) ---------------- */

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);
  const push = useCallback((t: Omit<Toast, "id">) => {
    idRef.current += 1;
    const id = idRef.current;
    setToasts((prev) => [...prev.slice(-2), { ...t, id }]);
  }, []);
  const dismiss = useCallback((id: number) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-[90] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:bottom-24 sm:items-end"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

const TOAST_ICON: Record<NonNullable<Toast["tone"]>, IconName> = { ok: "check", danger: "alert", info: "info" };

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (paused) return;
    const t = window.setTimeout(onDismiss, 5200);
    return () => window.clearTimeout(t);
  }, [paused, onDismiss]);
  const tone = toast.tone ?? "info";
  return (
    <motion.div
      layout={!reduce}
      initial={{ opacity: 0, y: reduce ? 0 : 16, scale: reduce ? 1 : 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.97, transition: { duration: dur.fast, ease: ease.out } }}
      transition={{ duration: dur.slow, ease: ease.drawer }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="glass glass--strong glass--float pointer-events-auto flex w-full max-w-[24rem] items-start gap-3 rounded-[var(--r-md)] p-3.5 pr-2.5"
      role={tone === "danger" ? "alert" : "status"}
    >
      <span
        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-[7px] ${
          tone === "ok" ? "bg-ok-soft text-ok" : tone === "danger" ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-ink"
        }`}
      >
        <Icon name={TOAST_ICON[tone]} size={14} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.9375rem] font-medium text-fg">{toast.title}</p>
        {toast.description && <p className="t-caption mt-0.5">{toast.description}</p>}
        {toast.action && (
          <button
            type="button"
            className="mt-2 text-sm font-medium text-brand-ink underline-offset-4 hover:underline"
            onClick={() => {
              toast.action?.onClick();
              onDismiss();
            }}
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button type="button" onClick={onDismiss} aria-label="Cerrar notificación" className="grid size-8 place-items-center rounded-full text-fg-3 hover:text-fg">
        <Icon name="x" size={15} />
      </button>
    </motion.div>
  );
}


/* ---------------- Estados ---------------- */
export function EmptyState({ icon = "inbox", title, children, action }: { icon?: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="relative mb-4 grid size-12 place-items-center rounded-[var(--r-md)] bg-surface-2 text-fg-3 shadow-[inset_0_0_0_1px_var(--mc-hairline)]">
        <Icon name={icon} size={22} />
        <span className="absolute -right-1 -bottom-1 size-2.5 rounded-[2px] bg-brand" aria-hidden />
      </span>
      <p className="font-medium text-fg">{title}</p>
      {children && <p className="t-caption mt-1 max-w-[34ch]">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ title, children, onRetry }: { title: string; children?: ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-[var(--r-md)] bg-danger-soft p-4">
      <Icon name="alert" size={20} className="mt-0.5 shrink-0 text-danger" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-fg">{title}</p>
        {children && <p className="t-small mt-0.5 text-fg-2">{children}</p>}
        {onRetry && (
          <button type="button" onClick={onRetry} className="btn btn--ghost btn--sm mt-3">
            <Icon name="refresh" size={15} />
            Reintentar
          </button>
        )}
      </div>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`skeleton block ${className}`} />;
}

/** Indicador de éxito: el punto cuadrado se convierte en un tilde. */
export function SuccessMark({ size = 64 }: { size?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className="relative grid place-items-center rounded-[22%] bg-brand text-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_12px_32px_-10px_rgb(124_58_237/0.7)]"
      style={{ width: size, height: size }}
      initial={reduce ? false : { scale: 0.6, rotate: -8, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", duration: 0.6, bounce: 0.3 }}
    >
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <motion.path
          d="m5 12.5 4.5 4.5L19 7.5"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.42, delay: 0.18, ease: ease.out }}
        />
      </svg>
    </motion.span>
  );
}
