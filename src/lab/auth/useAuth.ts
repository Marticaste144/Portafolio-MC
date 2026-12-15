import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuthError, createAuthClient, readAuthConfig, type AuthClient, type AuthConfig } from "./client";
import { isExpired, refreshDelay, type AuthErrorKind, type Session } from "./session";

/**
 * Estado de sesión de la administración.
 *
 * Guardado: sessionStorage (se borra al cerrar la pestaña y no se comparte
 * entre pestañas). Ningún dato de negocio se guarda en el navegador: solo los
 * tokens de la sesión. La renovación ocurre un minuto antes del vencimiento;
 * si falla, la sesión se cierra y se pide iniciar sesión otra vez.
 */
const KEY = "mc-admin-session";

export type AuthState =
  | { status: "unconfigured" }
  | { status: "loading" }
  | { status: "signedOut"; reason?: "expirada" | "salida" }
  | { status: "signedIn"; session: Session; admin: boolean };

function load(): Session | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    return s && typeof s.accessToken === "string" && typeof s.expiresAt === "number" ? s : null;
  } catch {
    return null;
  }
}

function save(s: Session | null) {
  try {
    if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento: la sesión vive solo en memoria */
  }
}

let sharedCfg: AuthConfig | null | undefined;
let shared: AuthClient | null | undefined;
/** Configuración pública de Supabase (URL + clave anon), o null si falta. */
export function authConfig(): AuthConfig | null {
  if (sharedCfg === undefined) sharedCfg = readAuthConfig();
  return sharedCfg;
}
export function authClient(): AuthClient | null {
  if (shared === undefined) {
    const cfg = authConfig();
    shared = cfg ? createAuthClient(cfg) : null;
  }
  return shared;
}

export function useAuth() {
  const client = authClient();
  const [state, setState] = useState<AuthState>(() => (client ? { status: "loading" } : { status: "unconfigured" }));
  const timer = useRef<number | undefined>(undefined);

  const end = useCallback((reason: "expirada" | "salida") => {
    save(null);
    window.clearTimeout(timer.current);
    setState({ status: "signedOut", reason });
  }, []);

  /** Confirma la sesión con la base (¿es administradora?) y la publica. */
  const adopt = useCallback(
    async (s: Session) => {
      if (!client) return;
      const admin = await client.isAdmin(s);
      save(s);
      setState({ status: "signedIn", session: s, admin });
    },
    [client],
  );

  const renew = useCallback(
    async (s: Session) => {
      if (!client) return;
      try {
        await adopt(await client.refresh(s.refreshToken));
      } catch (e) {
        if (e instanceof AuthError && e.kind === "network" && !isExpired(s, Date.now())) return;
        end("expirada");
      }
    },
    [adopt, client, end],
  );

  // Sesión guardada al cargar
  useEffect(() => {
    if (!client) return;
    const s = load();
    if (!s) {
      setState({ status: "signedOut" });
      return;
    }
    if (isExpired(s, Date.now())) void renew(s);
    else
      adopt(s).catch((e) => {
        if (e instanceof AuthError && e.kind === "expired") void renew(s);
        else end("expirada");
      });
  }, [client, adopt, renew, end]);

  // Renovación programada y control al volver a la pestaña
  const session = state.status === "signedIn" ? state.session : null;
  useEffect(() => {
    if (!session) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void renew(session), refreshDelay(session, Date.now()));
    const onVisible = () => {
      if (document.visibilityState === "visible" && isExpired(session, Date.now())) void renew(session);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session, renew]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthErrorKind | null> => {
      if (!client) return "unknown";
      try {
        await adopt(await client.signIn(email, password));
        return null;
      } catch (e) {
        return e instanceof AuthError ? e.kind : "unknown";
      }
    },
    [adopt, client],
  );

  const signOut = useCallback(async () => {
    if (client && session) await client.signOut(session.accessToken);
    end("salida");
  }, [client, session, end]);

  return useMemo(() => ({ state, signIn, signOut, client }), [state, signIn, signOut, client]);
}
