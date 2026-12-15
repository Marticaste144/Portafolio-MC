import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthError } from "../auth/client";
import {
  AUTH_MESSAGES,
  parseRecoveryFragment,
  RECOVERY_MESSAGE,
  remainingLockout,
  safeRedirect,
  validateLogin,
  validateNewPassword,
  MIN_PASSWORD,
  type Session,
} from "../auth/session";
import { useAuth } from "../auth/useAuth";
import { href, useRoute } from "../router";
import { Button, ThemeToggle } from "../ui/Controls";
import { TextField } from "../ui/Forms";
import { Icon } from "../ui/Icon";
import { Logo } from "../ui/Logo";

/**
 * Acceso a la administración. Sin registro público: las cuentas se crean a
 * mano. Mensajes que no revelan si un correo existe. Freno progresivo ante
 * intentos fallidos (además de los límites del servidor de Auth).
 */
const FAILS_KEY = "mc-login-failures";

function readFails(): { n: number; last: number | null } {
  try {
    const v = JSON.parse(sessionStorage.getItem(FAILS_KEY) ?? "null") as { n: number; last: number } | null;
    return v && typeof v.n === "number" ? v : { n: 0, last: null };
  } catch {
    return { n: 0, last: null };
  }
}
function writeFails(v: { n: number; last: number | null }) {
  try {
    if (v.n === 0) sessionStorage.removeItem(FAILS_KEY);
    else sessionStorage.setItem(FAILS_KEY, JSON.stringify(v));
  } catch {
    /* sin almacenamiento */
  }
}

function Notice({ tone, children }: { tone: "info" | "danger" | "ok"; children: React.ReactNode }) {
  const icon = tone === "danger" ? "alert" : tone === "ok" ? "check" : "info";
  return (
    <p
      role={tone === "danger" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-[var(--r-md)] px-3.5 py-2.5 text-[0.9375rem] text-fg ${tone === "danger" ? "bg-danger-soft" : tone === "ok" ? "bg-ok-soft" : "bg-info-soft"}`}
    >
      <Icon name={icon} size={18} className={`mt-0.5 shrink-0 ${tone === "danger" ? "text-danger" : tone === "ok" ? "text-ok" : "text-info"}`} />
      <span>{children}</span>
    </p>
  );
}

/** Encabezado del acceso: misma distribución que el cotizador (sin pasos). */
export function AccessHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex w-full items-center justify-between gap-4 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6 lg:px-8" data-testid="acceso-header">
      <a href={href("inicio")} aria-label="MC, volver al inicio" className="-m-2 rounded-full p-2">
        <Logo size={22} labelled={false} />
      </a>
      <div className="flex items-center gap-3">
        <ThemeToggle />
        {children}
      </div>
    </header>
  );
}

export function AccessShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="acc-shell mc-ambient flex min-h-[100dvh] flex-col">
      <AccessHeader />
      <main className="grid flex-1 place-items-center px-5 pb-16 sm:px-8">
        <section aria-labelledby="acceso-titulo" className="slab w-full max-w-[26rem] rounded-[var(--r-xl)] p-6 sm:p-8">
          <h1 id="acceso-titulo" className="t-h2 text-fg">
            {title}
          </h1>
          {children}
        </section>
      </main>
    </div>
  );
}

export function Unconfigured() {
  return (
    <AccessShell title="Administración">
      <div className="mt-5">
        <Notice tone="info">
          Este entorno no tiene Supabase configurado. Para usar la administración en local: <code className="font-code text-[0.875em]">npm run local:up</code>, después{" "}
          <code className="font-code text-[0.875em]">npm run local:admin</code> y reiniciá el servidor de desarrollo.
        </Notice>
      </div>
    </AccessShell>
  );
}

type Mode = "login" | "recover" | "recovered" | "newPassword" | "passwordDone";

export function Acceso() {
  const { params, anchor } = useRoute();
  const { state, signIn, client } = useAuth();
  const target = safeRedirect(params.get("volver"));
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fails, setFails] = useState(readFails);
  const [now, setNow] = useState(() => Date.now());
  const recovery = useRef<Session | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const focusField = (name: string) => (formRef.current?.elements.namedItem(name) as HTMLInputElement | null)?.focus();

  // Enlace de recuperación: se toma el token del fragmento y se borra de la URL
  useEffect(() => {
    if (!anchor) return;
    const s = parseRecoveryFragment(anchor, Date.now());
    history.replaceState(null, "", href("acceso"));
    if (s) {
      recovery.current = s;
      setMode("newPassword");
    }
  }, [anchor]);

  // Con sesión de administradora, directo al destino
  useEffect(() => {
    if (state.status === "signedIn" && state.admin) window.location.replace(href(target));
  }, [state, target]);

  const wait = remainingLockout(fails.n, fails.last, now);
  useEffect(() => {
    if (!wait) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [wait]);

  if (state.status === "unconfigured") return <Unconfigured />;

  const onLogin = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const v = validateLogin(email, password);
    setErrors(v);
    if (v.email || v.password) {
      focusField(v.email ? "email" : "password");
      return;
    }
    if (remainingLockout(fails.n, fails.last, Date.now())) return;
    setBusy(true);
    const err = await signIn(email, password);
    setBusy(false);
    if (err) {
      const next = err === "credentials" ? { n: fails.n + 1, last: Date.now() } : fails;
      setFails(next);
      writeFails(next);
      setNow(Date.now());
      setPassword("");
      setFormError(AUTH_MESSAGES[err]);
      return;
    }
    writeFails({ n: 0, last: null });
    setFails({ n: 0, last: null });
  };

  const onRecover = async (e: FormEvent) => {
    e.preventDefault();
    const v = validateLogin(email, "x");
    setErrors({ email: v.email });
    if (v.email || !client) {
      focusField("email");
      return;
    }
    setBusy(true);
    try {
      await client.recover(email, `${window.location.origin}/${href("acceso")}`);
      setMode("recovered");
    } catch (err) {
      setFormError(err instanceof AuthError && err.kind === "rate_limited" ? AUTH_MESSAGES.rate_limited : AUTH_MESSAGES.network);
    } finally {
      setBusy(false);
    }
  };

  const onNewPassword = async (e: FormEvent) => {
    e.preventDefault();
    const problem = validateNewPassword(password, confirm);
    setFormError(problem);
    if (problem || !client || !recovery.current) return;
    setBusy(true);
    try {
      await client.updatePassword(recovery.current.accessToken, password);
      await client.signOut(recovery.current.accessToken);
      recovery.current = null;
      setPassword("");
      setConfirm("");
      setMode("passwordDone");
    } catch (err) {
      setFormError(err instanceof AuthError && err.kind === "expired" ? "El enlace venció. Pedí uno nuevo." : AUTH_MESSAGES.unknown);
    } finally {
      setBusy(false);
    }
  };

  if (mode === "newPassword" || mode === "passwordDone") {
    return (
      <AccessShell title="Nueva contraseña">
        {mode === "passwordDone" ? (
          <div className="mt-5 grid gap-4">
            <Notice tone="ok">Tu contraseña se actualizó. Ya podés iniciar sesión.</Notice>
            <Button onClick={() => setMode("login")}>Iniciar sesión</Button>
          </div>
        ) : (
          <form className="mt-5 grid gap-4" onSubmit={onNewPassword} noValidate>
            <TextField label="Contraseña nueva" type="password" autoComplete="new-password" hint={`Al menos ${MIN_PASSWORD} caracteres.`} value={password} onChange={(e) => setPassword(e.target.value)} />
            <TextField label="Repetí la contraseña" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            {formError && <Notice tone="danger">{formError}</Notice>}
            <Button type="submit" loading={busy}>
              {busy ? "Guardando…" : "Guardar contraseña"}
            </Button>
          </form>
        )}
      </AccessShell>
    );
  }

  if (mode === "recover" || mode === "recovered") {
    return (
      <AccessShell title="Recuperar el acceso">
        {mode === "recovered" ? (
          <div className="mt-5 grid gap-4">
            <Notice tone="info">{RECOVERY_MESSAGE}</Notice>
            <Button variant="quiet" icon="arrowLeft" onClick={() => setMode("login")}>
              Volver
            </Button>
          </div>
        ) : (
          <form ref={formRef} className="mt-5 grid gap-4" onSubmit={onRecover} noValidate>
            <p className="t-body">Te enviamos un enlace para crear una contraseña nueva.</p>
            <TextField name="email" label="Correo" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
            {formError && <Notice tone="danger">{formError}</Notice>}
            <Button type="submit" loading={busy}>
              {busy ? "Enviando…" : "Enviar enlace"}
            </Button>
            <Button variant="quiet" icon="arrowLeft" onClick={() => (setMode("login"), setFormError(null))}>
              Volver
            </Button>
          </form>
        )}
      </AccessShell>
    );
  }

  const reason = state.status === "signedOut" ? state.reason : undefined;
  const noAccess = state.status === "signedIn" && !state.admin;

  return (
    <AccessShell title="Iniciar sesión">
      <p className="t-body mt-2">Acceso exclusivo para la administración de MC.</p>
      <form ref={formRef} className="mt-6 grid gap-4" onSubmit={onLogin} noValidate aria-busy={state.status === "loading" || busy}>
        {(params.get("motivo") === "expirada" || reason === "expirada") && <Notice tone="info">{AUTH_MESSAGES.expired}</Notice>}
        {(params.get("motivo") === "salida" || reason === "salida") && <Notice tone="ok">Cerraste la sesión.</Notice>}
        {noAccess && <Notice tone="danger">Esta cuenta no tiene acceso a la administración.</Notice>}
        <TextField
          name="email"
          label="Correo"
          type="email"
          autoComplete="username"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <TextField
          name="password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        {formError && <Notice tone="danger">{formError}</Notice>}
        {wait > 0 && (
          <p className="t-caption" role="status">
            Por seguridad, esperá {Math.ceil(wait / 1000)} s antes de volver a intentar.
          </p>
        )}
        <Button type="submit" loading={busy} disabled={wait > 0 || state.status === "loading"}>
          {busy ? "Ingresando…" : "Iniciar sesión"}
        </Button>
      </form>
      <button type="button" className="link mt-5 inline-flex min-h-11 items-center text-[0.9375rem]" onClick={() => (setMode("recover"), setFormError(null))}>
        ¿Olvidaste tu contraseña?
      </button>
    </AccessShell>
  );
}
