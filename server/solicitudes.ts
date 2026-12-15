import { checkPayload, MAX_BODY_BYTES, type SubmitCode } from "../src/lab/cotizador/submission.ts";

/**
 * Recepción de solicitudes del cotizador (servidor).
 *
 * Es el único camino de escritura para visitantes. Corre en una función de
 * Vercel (api/solicitudes.ts) y, en local, dentro del servidor de Vite
 * (vite.config.ts): el mismo código en los dos lados.
 *
 *  1. Solo POST con JSON, de hasta 16 KB, desde el propio sitio.
 *  2. Validación estricta compartida con el navegador (submission.ts).
 *  3. Campo trampa y, si está configurado, Cloudflare Turnstile.
 *  4. Hash del origen con sal (nunca se guarda la IP) para el límite.
 *  5. Llamada a submit_quote_request con la clave de servicio, que vive solo
 *     en el servidor. La base valida otra vez, limita y evita duplicados.
 *  6. Respuestas genéricas: nunca se devuelven detalles internos.
 */

export interface IntakeEnv {
  /** URL de la API REST: https://<proyecto>.supabase.co/rest/v1 (o la local). */
  restUrl?: string;
  serviceKey?: string;
  salt?: string;
  turnstileSecret?: string;
  /** Orígenes permitidos además del propio host (separados por comas). */
  allowedOrigins?: string;
}

export interface IntakeDeps {
  fetch: typeof fetch;
  /** IP de quien envía, tal como la informa la plataforma. */
  clientIp: string;
  log?: (event: string, detail?: Record<string, unknown>) => void;
}

const TURNSTILE_VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Lee las variables del servidor. SUPABASE_URL es la base del proyecto. */
export function intakeEnv(env: Record<string, string | undefined>): IntakeEnv {
  const base = env.SUPABASE_URL?.replace(/\/$/, "");
  return {
    restUrl: env.SUPABASE_REST_URL?.replace(/\/$/, "") || (base ? `${base}/rest/v1` : undefined),
    serviceKey: env.SUPABASE_SERVICE_ROLE_KEY || undefined,
    salt: env.INTAKE_ORIGIN_SALT || undefined,
    turnstileSecret: env.TURNSTILE_SECRET_KEY || undefined,
    allowedOrigins: env.INTAKE_ALLOWED_ORIGINS || undefined,
  };
}

const STATUS: Record<SubmitCode, number> = {
  invalid: 400,
  consent_required: 400,
  captcha: 400,
  rate_limited: 429,
  unavailable: 503,
  network: 503,
};

function reply(status: number, body: Record<string, unknown>, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra },
  });
}
const fail = (code: SubmitCode, extra?: Record<string, string>) => reply(STATUS[code], { ok: false, code }, extra);

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Lee el cuerpo con tope de tamaño (no confía en Content-Length). */
async function readLimited(req: Request, max: number): Promise<string | null> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > max) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(all);
}

/** Solo se aceptan envíos desde el propio sitio (o los orígenes configurados). */
function originAllowed(req: Request, env: IntakeEnv): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let o: URL;
  try {
    o = new URL(origin);
  } catch {
    return false;
  }
  if (host && o.host === host) return true;
  const extra = (env.allowedOrigins ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return extra.includes(o.origin);
}

async function verifyTurnstile(secret: string, token: string | undefined, ip: string, deps: IntakeDeps): Promise<boolean> {
  if (!token) return false;
  try {
    const form = new URLSearchParams({ secret, response: token, remoteip: ip });
    const res = await deps.fetch(TURNSTILE_VERIFY, { method: "POST", body: form, signal: AbortSignal.timeout(6000) });
    const data = (await res.json().catch(() => null)) as { success?: boolean } | null;
    return data?.success === true;
  } catch {
    return false;
  }
}

export async function handleSolicitud(req: Request, env: IntakeEnv, deps: IntakeDeps): Promise<Response> {
  const log = deps.log ?? (() => {});
  if (req.method !== "POST") return reply(405, { ok: false, code: "invalid" }, { Allow: "POST" });
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return reply(415, { ok: false, code: "invalid" });
  if (!originAllowed(req, env)) return reply(403, { ok: false, code: "invalid" });
  if (!env.restUrl || !env.serviceKey || !env.salt) {
    log("intake.misconfigured");
    return fail("unavailable");
  }

  const raw = await readLimited(req, MAX_BODY_BYTES);
  if (raw === null) return reply(413, { ok: false, code: "invalid" });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("invalid");
  }

  const checked = checkPayload(body);
  if (!checked.ok) {
    log("intake.invalid", { fields: Object.keys(checked.fields) });
    return checked.fields.consent && Object.keys(checked.fields).length === 1 ? fail("consent_required") : fail("invalid");
  }
  if (checked.spam) {
    log("intake.honeypot");
    return fail("invalid");
  }
  const { captchaToken, website: _website, ...payload } = checked.value;
  void _website;

  if (env.turnstileSecret && !(await verifyTurnstile(env.turnstileSecret, captchaToken, deps.clientIp, deps))) {
    log("intake.captcha_failed");
    return fail("captcha");
  }

  const originHash = await sha256Hex(`${env.salt}:${deps.clientIp}`);
  let res: Response;
  try {
    res = await deps.fetch(`${env.restUrl}/rpc/submit_quote_request`, {
      method: "POST",
      headers: {
        apikey: env.serviceKey,
        Authorization: `Bearer ${env.serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ payload, origin_hash: originHash }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    log("intake.db_unreachable");
    return fail("unavailable");
  }
  const result = (await res.json().catch(() => null)) as { ok?: boolean; code?: string; duplicate?: boolean } | null;
  if (!res.ok || !result) {
    log("intake.db_error", { status: res.status });
    return fail("unavailable");
  }
  if (result.ok === true) return reply(201, { ok: true });
  const code = result.code === "rate_limited" || result.code === "consent_required" ? result.code : "invalid";
  log("intake.rejected", { code });
  return fail(code, code === "rate_limited" ? { "Retry-After": "600" } : {});
}
