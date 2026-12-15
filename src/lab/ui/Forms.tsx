import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";

interface FieldShellProps {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}

/** Etiqueta arriba, ayuda o error debajo. Nunca el placeholder como etiqueta. */
function FieldShell({ label, hint, error, optional, children }: FieldShellProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={id} className="t-label flex items-baseline justify-between gap-3">
        <span>{label}</span>
        {optional && <span className="t-caption font-normal">Opcional</span>}
      </label>
      {children({ id, describedBy, invalid: !!error })}
      {error ? (
        <p id={errId} className="field__error" role="alert">
          <Icon name="alert" size={15} className="mt-[1px] shrink-0" />
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="field__hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

type Shared = { label: string; hint?: string; error?: string; optional?: boolean };

export function TextField({ label, hint, error, optional, className = "", ...rest }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FieldShell label={label} hint={hint} error={error} optional={optional}>
      {({ id, describedBy, invalid }) => (
        <input id={id} aria-describedby={describedBy} aria-invalid={invalid || undefined} className={`input ${className}`} {...rest} />
      )}
    </FieldShell>
  );
}

export function TextArea({ label, hint, error, optional, className = "", ...rest }: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FieldShell label={label} hint={hint} error={error} optional={optional}>
      {({ id, describedBy, invalid }) => (
        <textarea id={id} aria-describedby={describedBy} aria-invalid={invalid || undefined} className={`input ${className}`} {...rest} />
      )}
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  optional,
  options,
  className = "",
  ...rest
}: Shared & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  return (
    <FieldShell label={label} hint={hint} error={error} optional={optional}>
      {({ id, describedBy, invalid }) => (
        <select id={id} aria-describedby={describedBy} aria-invalid={invalid || undefined} className={`input ${className}`} {...rest}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}

export function Checkbox({
  label,
  description,
  type = "checkbox",
  ...rest
}: { label: string; description?: string; type?: "checkbox" | "radio" } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input id={id} type={type} className="check mt-[2px]" aria-describedby={description ? `${id}-d` : undefined} {...rest} />
      <label htmlFor={id} className="cursor-pointer">
        <span className="t-label block">{label}</span>
        {description && (
          <span id={`${id}-d`} className="t-caption block">
            {description}
          </span>
        )}
      </label>
    </div>
  );
}

interface ChoiceCardProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  type?: "checkbox" | "radio";
  title: string;
  description?: string;
  icon?: IconName;
}

/** Tarjeta seleccionable: input nativo (teclado y lectores de pantalla gratis) con piel MC. */
export function ChoiceCard({ type = "radio", title, description, icon, className = "", ...rest }: ChoiceCardProps) {
  return (
    <label className={`choice ${className}`}>
      <input type={type} className="check" {...rest} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-medium text-fg">
          {icon && <Icon name={icon} size={18} className="text-fg-3" />}
          {title}
        </span>
        {description && <span className="t-caption mt-1 block">{description}</span>}
      </span>
    </label>
  );
}
