import { motion } from "framer-motion";
import { useId, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from "react";
import { spring } from "../motion";
import { useTheme } from "../themeContext";
import { Icon, type IconName } from "./Icon";

type Variant = "primary" | "secondary" | "ghost" | "quiet" | "danger" | "glass";
type Size = "sm" | "md" | "lg";

interface BaseProps {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  iconEnd?: IconName;
  iconOnly?: boolean;
  children?: ReactNode;
}

function classes(variant: Variant, size: Size, iconOnly?: boolean, extra = "") {
  const v = variant === "glass" ? "glass glass--quiet text-fg" : `btn--${variant}`;
  return `btn ${v} ${size === "md" ? "" : `btn--${size}`} ${iconOnly ? "btn--icon" : ""} ${extra}`.trim();
}

interface ButtonProps extends BaseProps, ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  icon,
  iconEnd,
  iconOnly,
  loading,
  children,
  className,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={classes(variant, size, iconOnly, className)}
      disabled={disabled || loading}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <span className="mc-loader" aria-hidden>
          <span />
          <span />
          <span />
        </span>
      ) : (
        icon && <Icon name={icon} size={size === "sm" ? 16 : 18} />
      )}
      {iconOnly ? null : children}
      {!loading && iconEnd && <Icon name={iconEnd} size={size === "sm" ? 16 : 18} />}
    </button>
  );
}

interface ButtonLinkProps extends BaseProps, AnchorHTMLAttributes<HTMLAnchorElement> {
  external?: boolean;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  icon,
  iconEnd,
  iconOnly,
  children,
  className,
  external,
  ...rest
}: ButtonLinkProps) {
  return (
    <a
      className={classes(variant, size, iconOnly, className)}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === "sm" ? 16 : 18} />}
      {iconOnly ? null : children}
      {iconEnd && <Icon name={iconEnd} size={size === "sm" ? 16 : 18} />}
      {external && <span className="sr-only"> (se abre en una pestaña nueva)</span>}
    </a>
  );
}

/**
 * Selector de tema. El pulgar es el punto cuadrado de MC: se desplaza entre
 * sol y luna con un spring corto. La transición del tema se expande en círculo
 * desde este control.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  /*
   * Geometría exacta: 4 + 28 + 4 + 28 + 4 = 68 × 36 px. Los íconos de fondo y
   * el indicador comparten las mismas dos celdas de 28 px, así quedan
   * centrados al píxel. Radios concéntricos: 11 px afuera, 7 px adentro.
   */
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Tema oscuro"
      title={dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
      className={`theme-toggle glass glass--quiet press relative inline-grid h-9 w-[68px] shrink-0 grid-cols-[28px_28px] items-center gap-1 rounded-[11px] p-1 ${className}`}
    >
      <span className="relative z-[2] grid size-7 place-items-center text-fg-3" aria-hidden>
        <Icon name="sun" size={16} />
      </span>
      <span className="relative z-[2] grid size-7 place-items-center text-fg-3" aria-hidden>
        <Icon name="moon" size={15} />
      </span>
      <motion.span
        aria-hidden
        className="absolute top-1 left-1 z-[3] grid size-7 place-items-center rounded-[7px] bg-brand text-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_2px_6px_-1px_rgb(76_29_149/0.5)]"
        initial={false}
        animate={{ x: dark ? 32 : 0 }}
        transition={spring.snap}
      >
        {dark ? <Icon name="moon" size={15} /> : <Icon name="sun" size={16} />}
      </motion.span>
    </button>
  );
}

/** Preferencia completa (Sistema / Claro / Oscuro) para menús y ajustes */
export function ThemePreference() {
  const { pref, setPref } = useTheme();
  return (
    <Segmented
      label="Tema"
      value={pref}
      onChange={(v, origin) => setPref(v as typeof pref, origin)}
      options={[
        { value: "system", label: "Sistema", icon: "monitor" },
        { value: "light", label: "Claro", icon: "sun" },
        { value: "dark", label: "Oscuro", icon: "moon" },
      ]}
    />
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T, origin: { x: number; y: number }) => void;
  options: { value: T; label: string; icon?: IconName; count?: number }[];
  size?: "sm" | "md";
  hideLabels?: boolean;
}

/** Control segmentado (filtros, vistas). El indicador se desliza con layoutId. */
export function Segmented<T extends string>({ label, value, onChange, options, size = "md", hideLabels }: SegmentedProps<T>) {
  const id = useId();
  const h = size === "sm" ? "h-8 text-[0.8125rem]" : "h-9 text-sm";
  return (
    <div role="radiogroup" aria-label={label} className="glass glass--quiet inline-flex rounded-full p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={hideLabels ? o.label : undefined}
            title={hideLabels ? o.label : undefined}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              onChange(o.value, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
            }}
            onKeyDown={(e) => {
              const i = options.findIndex((x) => x.value === value);
              const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
              if (!delta) return;
              e.preventDefault();
              const next = options[(i + delta + options.length) % options.length];
              const btn = e.currentTarget.parentElement?.querySelectorAll("button")[options.indexOf(next)];
              btn?.focus();
              const r = e.currentTarget.getBoundingClientRect();
              onChange(next.value, { x: r.left, y: r.top });
            }}
            tabIndex={active ? 0 : -1}
            className={`press relative inline-flex ${h} items-center gap-1.5 rounded-full px-3 font-medium transition-colors duration-150 ${
              active ? "text-fg" : "text-fg-3 hover:text-fg"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={spring.snap}
                className="absolute inset-0 rounded-full bg-raised shadow-[0_1px_2px_hsl(var(--shadow-hue)/0.14),inset_0_0_0_1px_var(--mc-hairline)]"
              />
            )}
            <span className="relative z-[1] inline-flex items-center gap-1.5">
              {o.icon && <Icon name={o.icon} size={15} />}
              {!hideLabels && o.label}
              {o.count !== undefined && <span className="tnum text-fg-3">{o.count}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface SearchFieldProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label: string;
  shortcut?: string;
  className?: string;
}

export function SearchField({ value, onChange, placeholder, label, shortcut, className = "" }: SearchFieldProps) {
  const id = useId();
  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon name="search" size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-3" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input !min-h-10 !rounded-full !py-2 !pl-9 !pr-12"
        autoComplete="off"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Borrar búsqueda"
          className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-fg-3 hover:text-fg"
        >
          <Icon name="x" size={15} />
        </button>
      ) : (
        shortcut && (
          <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md px-1.5 font-code text-[0.75rem] text-fg-3 shadow-[inset_0_0_0_1px_var(--mc-hairline-strong)]">
            {shortcut}
          </kbd>
        )
      )}
    </div>
  );
}
