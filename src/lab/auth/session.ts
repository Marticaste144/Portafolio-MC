/**
 * Lógica de sesión de la administración, sin dependencias del navegador
 * (se prueba con node --test).
 *
 * La autorización real vive en la base (RLS + private.is_admin()): todo lo de
 * acá mejora la experiencia y reduce errores, pero nunca es la única barrera.
 */

export interface AuthUser {
  id: string;
  email: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Vencimiento del token de acceso, en segundos desde epoch */
  expiresAt: number;
  user: AuthUser;
}

/** Respuesta de /auth/v1/token de Supabase Auth (GoTrue). */
interface TokenResponse {
  access_token?: unknown;
  refresh_token?: unknown;
  expires_in?: unknown;
  expires_at?: unknown;
  user?: { id?: unknown; email?: unknown } | null;
}

const isStr = (v: unknown): v is string => typeof v === "string" && v.length > 0;

/** Valida la forma de la respuesta: nunca se confía en un objeto incompleto. */
export function parseTokenResponse(json: unknown, nowMs: number): Session | null {
  if (!json || typeof json !== "object") return null;
  const r = json as TokenResponse;
  if (!isStr(r.access_token) || !isStr(r.refresh_token) || !r.user || !isStr(r.user.id)) return null;
  const expiresAt =
    typeof r.expires_at === "number" && Number.isFinite(r.expires_at)
      ? r.expires_at
      : typeof r.expires_in === "number" && Number.isFinite(r.expires_in)
        ? Math.floor(nowMs / 1000) + r.expires_in
        : null;
  if (expiresAt === null) return null;
  return {
    accessToken: r.access_token,
    refreshToken: r.refresh_token,
    expiresAt,
    user: { id: r.user.id, email: isStr(r.user.email) ? r.user.email : "" },
  };
}

/** Vencida (con un margen para relojes desfasados). */
export const isExpired = (s: Session, nowMs: number, skewS = 10) => nowMs / 1000 >= s.expiresAt - skewS;

/** Conviene renovar: falta menos que el margen para el vencimiento. */
export const needsRefresh = (s: Session, nowMs: number, marginS = 60) => nowMs / 1000 >= s.expiresAt - marginS;

/** Milisegundos hasta el momento de renovar (nunca negativo). */
export const refreshDelay = (s: Session, nowMs: number, marginS = 60) => Math.max(0, (s.expiresAt - marginS) * 1000 - nowMs);

/**
 * Redirección segura después de iniciar sesión: solo a vistas privadas
 * conocidas de este sitio. Cualquier otra cosa (URLs externas, //dominio,
 * javascript:, rutas inventadas) vuelve al destino por defecto.
 */
export const PRIVATE_VIEWS = ["privado"] as const;
export type PrivateView = (typeof PRIVATE_VIEWS)[number];

export function safeRedirect(value: string | null | undefined): PrivateView {
  const v = (value ?? "").trim();
  return (PRIVATE_VIEWS as readonly string[]).includes(v) ? (v as PrivateView) : "privado";
}

/**
 * Freno progresivo en el navegador después de varios intentos fallidos. Es
 * una cortesía (evita castigar a la persona y desalienta scripts simples): la
 * protección real contra fuerza bruta la aplican los límites de Supabase Auth
 * por IP y, si se habilita, el CAPTCHA.
 */
export const FREE_ATTEMPTS = 3;
export const MAX_WAIT_MS = 60_000;

export function lockoutMs(failures: number): number {
  if (failures < FREE_ATTEMPTS) return 0;
  return Math.min(MAX_WAIT_MS, 2 ** (failures - FREE_ATTEMPTS) * 2_000);
}

export function remainingLockout(failures: number, lastFailureAt: number | null, nowMs: number): number {
  if (!lastFailureAt) return 0;
  return Math.max(0, lastFailureAt + lockoutMs(failures) - nowMs);
}

/** Validación de formulario (la definitiva la hace el servidor de Auth). */
export function validateLogin(email: string, password: string): { email?: string; password?: string } {
  const errors: { email?: string; password?: string } = {};
  const e = email.trim();
  if (!e) errors.email = "Ingresá tu correo.";
  else if (e.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e)) errors.email = "Revisá el formato del correo.";
  if (!password) errors.password = "Ingresá tu contraseña.";
  else if (password.length > 128) errors.password = "La contraseña es demasiado larga.";
  return errors;
}

export const MIN_PASSWORD = 12;

export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD) return `Usá al menos ${MIN_PASSWORD} caracteres.`;
  if (password.length > 128) return "La contraseña es demasiado larga.";
  if (password !== confirm) return "Las contraseñas no coinciden.";
  return null;
}

export type AuthErrorKind = "credentials" | "rate_limited" | "network" | "expired" | "unknown";

/**
 * Mensajes sin enumeración: el mismo texto si el correo no existe o si la
 * contraseña es incorrecta. La recuperación siempre responde lo mismo.
 */
export const AUTH_MESSAGES: Record<AuthErrorKind, string> = {
  credentials: "El correo o la contraseña no son correctos.",
  rate_limited: "Hubo demasiados intentos. Esperá unos minutos y volvé a probar.",
  network: "No se pudo conectar con el servidor. Revisá tu conexión.",
  expired: "Tu sesión venció. Iniciá sesión de nuevo.",
  unknown: "No se pudo iniciar sesión. Probá de nuevo en unos minutos.",
};

export const RECOVERY_MESSAGE = "Si el correo corresponde a una cuenta, vas a recibir un enlace para crear una contraseña nueva.";

export function classifyAuthError(status: number | null): AuthErrorKind {
  if (status === null) return "network";
  if (status === 400 || status === 401 || status === 403 || status === 404 || status === 422) return "credentials";
  if (status === 429) return "rate_limited";
  return "unknown";
}

/**
 * Datos que llegan en el fragmento del enlace de recuperación
 * (#access_token=...&type=recovery). Se leen una vez y se borran de la URL.
 */
export function parseRecoveryFragment(fragment: string, nowMs: number): Session | null {
  const p = new URLSearchParams(fragment.replace(/^#/, ""));
  if (p.get("type") !== "recovery") return null;
  const access = p.get("access_token");
  const refresh = p.get("refresh_token");
  const expiresIn = Number(p.get("expires_in"));
  if (!access || !refresh || !Number.isFinite(expiresIn) || expiresIn <= 0) return null;
  return { accessToken: access, refreshToken: refresh, expiresAt: Math.floor(nowMs / 1000) + expiresIn, user: { id: "", email: "" } };
}
