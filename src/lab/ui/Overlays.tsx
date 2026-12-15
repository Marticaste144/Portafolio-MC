import { cloneElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

/* ---------------- Menú ---------------- */
export interface MenuItem {
  label: string;
  icon?: IconName;
  onSelect: () => void;
  tone?: "danger";
  disabled?: boolean;
}

interface MenuProps {
  label: string;
  items: MenuItem[];
  trigger: (props: { "aria-haspopup": "menu"; "aria-expanded": boolean; "aria-controls": string; onClick: () => void; onKeyDown: (e: React.KeyboardEvent) => void; ref: React.Ref<HTMLButtonElement> }) => ReactNode;
  align?: "start" | "end";
  /** Hacia dónde se abre: abajo (por defecto) o arriba, para disparadores al pie de la pantalla. */
  side?: "bottom" | "top";
}

/** Menú accesible: flechas, Home/End, Escape devuelve el foco al disparador. */
export function Menu({ label, items, trigger, align = "end", side = "bottom" }: MenuProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const focusItem = (i: number) => {
    const els = listRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not([disabled])");
    if (!els?.length) return;
    els[(i + els.length) % els.length].focus();
  };

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => focusItem(0));
    const onDown = (e: PointerEvent) => {
      if (!listRef.current?.contains(e.target as Node) && !triggerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="relative inline-block">
      {trigger({
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": id,
        onClick: () => setOpen((o) => !o),
        onKeyDown: (e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        },
        ref: triggerRef,
      })}
      {open && (
        <div
          ref={listRef}
          id={id}
          role="menu"
          aria-label={label}
          style={{ "--origin": `${side === "top" ? "bottom" : "top"} ${align === "end" ? "right" : "left"}` } as React.CSSProperties}
          className={`popover glass glass--strong glass--float absolute ${side === "top" ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"} z-50 min-w-[13rem] rounded-[var(--r-md)] p-1.5 ${align === "end" ? "right-0" : "left-0"}`}
          onKeyDown={(e) => {
            const els = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not([disabled])") ?? []);
            const i = els.indexOf(document.activeElement as HTMLButtonElement);
            const target = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: els.length - 1 }[e.key];
            if (target !== undefined) {
              e.preventDefault();
              focusItem(target);
            } else if (e.key === "Escape" || e.key === "Tab") {
              close();
            }
          }}
        >
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              disabled={it.disabled}
              onClick={() => {
                it.onSelect();
                close();
              }}
              className={`relative z-[2] flex w-full items-center gap-2.5 rounded-[var(--r-xs)] px-2.5 py-2 text-left text-[0.9375rem] outline-none transition-colors duration-100 focus-visible:bg-[color-mix(in_oklab,var(--mc-fg)_8%,transparent)] hover:bg-[color-mix(in_oklab,var(--mc-fg)_6%,transparent)] disabled:opacity-45 ${
                it.tone === "danger" ? "text-danger" : "text-fg"
              }`}
            >
              {it.icon && <Icon name={it.icon} size={17} className={it.tone === "danger" ? "" : "text-fg-3"} />}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Tooltip ---------------- */
let lastTooltipClose = 0;

/**
 * Tooltip con demora inicial (evita activaciones accidentales) e instantáneo
 * si otro tooltip se cerró hace menos de 400 ms. Aparece también con el foco.
 */
export function Tooltip({ content, children, side = "top" }: { content: string; children: ReactElement<Record<string, unknown>>; side?: "top" | "bottom" }) {
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const timer = useRef<number>(0);
  const id = useId();

  const show = () => {
    const warm = Date.now() - lastTooltipClose < 400;
    setInstant(warm);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(true), warm ? 0 : 450);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    if (open) lastTooltipClose = Date.now();
    setOpen(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <span className="relative inline-flex" onPointerEnter={show} onPointerLeave={hide} onFocus={show} onBlur={hide} onKeyDown={(e) => e.key === "Escape" && hide()}>
      {cloneElement(children, { "aria-describedby": open ? id : undefined })}
      {open && (
        <span
          id={id}
          role="tooltip"
          style={{ "--origin": side === "top" ? "bottom center" : "top center", transitionDuration: instant ? "0ms" : undefined } as React.CSSProperties}
          className={`popover tooltip absolute left-1/2 z-50 -translate-x-1/2 ${side === "top" ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]"}`}
        >
          {content}
        </span>
      )}
    </span>
  );
}

/* ---------------- Diálogo ---------------- */
interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
}

/** <dialog> nativo: foco atrapado, Escape y capa superior sin librerías. */
export function Dialog({ open, onClose, title, description, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="mc-dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="glass glass--strong glass--float rounded-[var(--r-lg)] p-6">
        <div className="relative z-[2]">
          <h2 id={titleId} className="t-h3 pr-8">
            {title}
          </h2>
          {description && (
            <p id={descId} className="t-body mt-2">
              {description}
            </p>
          )}
          {children && <div className="mt-4">{children}</div>}
          {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
          <button type="button" onClick={onClose} aria-label="Cerrar" className="absolute -top-2 -right-2 grid size-9 place-items-center rounded-full text-fg-3 hover:text-fg">
            <Icon name="x" size={18} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
