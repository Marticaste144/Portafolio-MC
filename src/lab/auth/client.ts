import { classifyAuthError, parseTokenResponse, type AuthErrorKind, type Session } from "./session.ts";

/**
 * Cliente mínimo de Supabase Auth (GoTrue) y de la API REST, con fetch.
 *
 * Por qué sin @supabase/supabase-js: en esta etapa solo hacen falta seis
 * llamadas y así no se agrega una dependencia (≈ 50 KB) sin autorización. Si
 * en el Bloque 6 se adopta el SDK, esta interfaz se mantiene.
 *
 * Solo usa la clave pública (anon/publishable), pensada para el navegador:
 * no da permisos por sí misma; los permisos salen del JWT de la sesión y de
 * las políticas RLS. La clave de servicio NUNCA se usa acá.
 */

export interface AuthConfig {
  url: string;
  anonKey: string;
}

/**
 * Variables públicas de Vite (VITE_*): quedan en el bundle a propósito.
 *  - Producción: https://<proyecto>.supabase.co
 *  - Local: http://localhost o 127.0.0.1, o una ruta del mismo origen
 *    («/supabase») que el servidor de desarrollo reenvía a Auth y a la API
 *    locales (ver vite.config.ts y npm run local:up).
 */
export function readAuthConfig(
  env: Record<string, string | undefined> = import.meta.env,
  origin: string | undefined = globalThis.location?.origin,
): AuthConfig | null {
  const raw = env.VITE_SUPABASE_URL?.trim();
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!raw || !anonKey) return null;
  const url = raw.replace(/\/$/, "");
  // Ruta del mismo origen: solo letras, números y guiones (nada de «//» ni «..»)
  if (/^\/[a-z0-9-]+$/.test(url)) return origin && /^https?:\/\/[^\s/]+$/.test(origin) ? { url: `${origin}${url}`, anonKey } : null;
  // https en producción; http solo para la máquina local
  if (!/^https:\/\/[^\s/]+$/.test(url) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url)) return null;
  return { url, anonKey };
}

export class AuthError extends Error {
  kind: AuthErrorKind;
  constructor(kind: AuthErrorKind) {
    super(kind);
    this.kind = kind;
  }
}

type Fetch = typeof fetch;

export function createAuthClient(cfg: AuthConfig, f: Fetch = (...a) => fetch(...a), now: () => number = Date.now) {
  const headers = (token?: string): HeadersInit => ({
    apikey: cfg.anonKey,
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  async function call(path: string, init: RequestInit): Promise<Response> {
    let res: Response;
    try {
      res = await f(`${cfg.url}${path}`, { ...init, credentials: "omit", cache: "no-store" });
    } catch {
      throw new AuthError("network");
    }
    return res;
  }

  async function tokenRequest(grant: "password" | "refresh_token", body: Record<string, string>): Promise<Session> {
    const res = await call(`/auth/v1/token?grant_type=${grant}`, { method: "POST", headers: headers(), body: JSON.stringify(body) });
    if (!res.ok) throw new AuthError(grant === "refresh_token" && res.status !== 429 && res.status < 500 ? "expired" : classifyAuthError(res.status));
    const session = parseTokenResponse(await res.json().catch(() => null), now());
    if (!session) throw new AuthError("unknown");
    return session;
  }

  return {
    signIn: (email: string, password: string) => tokenRequest("password", { email: email.trim().toLowerCase(), password }),

    refresh: (refreshToken: string) => tokenRequest("refresh_token", { refresh_token: refreshToken }),

    /** Revoca el refresh token en el servidor. Si falla, la sesión local se borra igual. */
    async signOut(accessToken: string): Promise<void> {
      try {
        await call("/auth/v1/logout?scope=local", { method: "POST", headers: headers(accessToken) });
      } catch {
        /* sin conexión: se cierra igual en este dispositivo */
      }
    },

    /** Siempre se resuelve igual, exista o no la cuenta (sin enumeración). */
    async recover(email: string, redirectTo: string): Promise<void> {
      const q = new URLSearchParams({ redirect_to: redirectTo });
      const res = await call(`/auth/v1/recover?${q}`, { method: "POST", headers: headers(), body: JSON.stringify({ email: email.trim().toLowerCase() }) });
      if (res.status === 429) throw new AuthError("rate_limited");
    },

    async updatePassword(accessToken: string, password: string): Promise<void> {
      const res = await call("/auth/v1/user", { method: "PUT", headers: headers(accessToken), body: JSON.stringify({ password }) });
      if (!res.ok) throw new AuthError(res.status === 401 ? "expired" : classifyAuthError(res.status));
    },

    /**
     * ¿La cuenta es administradora? Lo responde la base: la política de
     * admin_users solo deja ver la fila propia. Un usuario común recibe [].
     */
    async isAdmin(session: Session): Promise<boolean> {
      const q = new URLSearchParams({ select: "user_id,active", user_id: `eq.${session.user.id}` });
      const res = await call(`/rest/v1/admin_users?${q}`, { method: "GET", headers: headers(session.accessToken) });
      if (res.status === 401) throw new AuthError("expired");
      if (!res.ok) throw new AuthError(classifyAuthError(res.status));
      const rows = (await res.json().catch(() => [])) as { user_id?: string; active?: boolean }[];
      return Array.isArray(rows) && rows.some((r) => r.user_id === session.user.id && r.active === true);
    },
  };
}

export type AuthClient = ReturnType<typeof createAuthClient>;

/**
 * Lectura autorizada de la API REST con el JWT de la sesión. Lo que se ve lo
 * decide RLS en la base: con una cuenta sin permiso la respuesta es vacía.
 * Devuelve las filas y el total exacto (encabezado Content-Range).
 */
export async function restSelect<T>(
  cfg: AuthConfig,
  accessToken: string,
  table: string,
  query: Record<string, string>,
  f: Fetch = (...a) => fetch(...a),
): Promise<{ rows: T[]; total: number | null }> {
  if (!/^[a-z_]+$/.test(table)) throw new AuthError("unknown");
  let res: Response;
  try {
    res = await f(`${cfg.url}/rest/v1/${table}?${new URLSearchParams(query)}`, {
      method: "GET",
      headers: { apikey: cfg.anonKey, Authorization: `Bearer ${accessToken}`, Prefer: "count=exact" },
      credentials: "omit",
      cache: "no-store",
    });
  } catch {
    throw new AuthError("network");
  }
  if (res.status === 401) throw new AuthError("expired");
  if (!res.ok) throw new AuthError(classifyAuthError(res.status));
  const rows = (await res.json().catch(() => [])) as T[];
  const range = res.headers.get("content-range");
  const total = range && /\/\d+$/.test(range) ? Number(range.split("/")[1]) : null;
  return { rows: Array.isArray(rows) ? rows : [], total };
}
