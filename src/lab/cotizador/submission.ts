import {
  ADVICE,
  contactError,
  featuresFor,
  LIMITS,
  normalizeWhatsapp,
  OTHER_RUBRO,
  RUBROS,
  SOLUTIONS,
  UNSURE,
  type Answers,
  type SolutionId,
} from "./logic.ts";

/**
 * Solicitud del cotizador tal como viaja al servidor.
 *
 * El MISMO módulo arma el envío en el navegador y lo valida en el servidor
 * (server/solicitudes.ts): catálogo, compatibilidad de funciones, formatos y
 * largos. La base vuelve a validar formatos y aplica el límite por origen.
 */
export interface QuotePayload {
  /** Generada en el navegador por cada solicitud: un reintento no duplica. */
  submissionKey: string;
  solutions: SolutionId[];
  rubros: string[];
  rubroOtro: string;
  features: string[];
  otherNeeds: string;
  name: string;
  business: string;
  channel: "whatsapp" | "email";
  /** WhatsApp: solo dígitos (E.164 sin «+»). Correo: en minúsculas. */
  contact: string;
  notes: string;
  consent: boolean;
  /** Identificador del proyecto desde el que se pidió presupuesto, o "". */
  reference: string;
  /** Campo trampa: invisible para personas, los robots lo completan. */
  website: string;
  /** Token de Cloudflare Turnstile, solo si el CAPTCHA está activado. */
  captchaToken?: string;
}

export const MAX_BODY_BYTES = 16384;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const REF_RE = /^[a-z0-9-]{1,80}$/;
const KEYS = new Set<keyof QuotePayload>([
  "submissionKey", "solutions", "rubros", "rubroOtro", "features", "otherNeeds", "name", "business",
  "channel", "contact", "notes", "consent", "reference", "website", "captchaToken",
]);

/**
 * Texto libre seguro: normalizado (NFC), sin caracteres de control salvo
 * saltos de línea y tabulaciones, y sin espacios sobrantes en los extremos.
 * El contenido se guarda como texto y React lo escapa al mostrarlo: nunca se
 * interpreta como HTML.
 */
export function cleanText(v: string): string {
  // eslint-disable-next-line no-control-regex
  return v.normalize("NFC").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
}

export function buildPayload(
  a: Answers,
  opts: { submissionKey: string; reference?: string | null; captchaToken?: string; website?: string },
): QuotePayload {
  const contact = a.channel === "whatsapp" ? normalizeWhatsapp(a.contact) : cleanText(a.contact).toLowerCase();
  return {
    submissionKey: opts.submissionKey,
    solutions: a.solutions,
    rubros: a.rubros,
    rubroOtro: a.rubros.includes(OTHER_RUBRO) ? cleanText(a.rubroOtro) : "",
    features: a.features,
    otherNeeds: cleanText(a.otherNeeds),
    name: cleanText(a.name),
    business: cleanText(a.business),
    channel: a.channel,
    contact,
    notes: cleanText(a.notes),
    consent: a.consent,
    reference: opts.reference && REF_RE.test(opts.reference) ? opts.reference : "",
    website: opts.website ?? "",
    ...(opts.captchaToken ? { captchaToken: opts.captchaToken } : {}),
  };
}

export type CheckResult = { ok: true; value: QuotePayload; spam: boolean } | { ok: false; fields: Record<string, string> };

const isStr = (v: unknown): v is string => typeof v === "string";
const strList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);
const unique = (l: string[]) => new Set(l).size === l.length;

/**
 * Validación estricta de lo que llega al servidor: tipos, claves conocidas,
 * catálogo, compatibilidad y largos. Devuelve los campos con error (para
 * registro interno; al visitante se le responde con un código genérico).
 */
export function checkPayload(input: unknown): CheckResult {
  const f: Record<string, string> = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false, fields: { _: "no es un objeto" } };
  const o = input as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!KEYS.has(k as keyof QuotePayload)) f[k] = "campo desconocido";

  if (!isStr(o.submissionKey) || !UUID_RE.test(o.submissionKey)) f.submissionKey = "formato";

  const solutionIds = SOLUTIONS.map((s) => s.id) as string[];
  if (!strList(o.solutions) || o.solutions.length < 1 || o.solutions.length > solutionIds.length || !unique(o.solutions) || o.solutions.some((s) => !solutionIds.includes(s))) {
    f.solutions = "catálogo";
  } else if (o.solutions.includes(UNSURE) && o.solutions.length > 1) f.solutions = "«Todavía no sé» es excluyente";

  const rubroIds = RUBROS.map((r) => r.id);
  if (!strList(o.rubros) || o.rubros.length < 1 || o.rubros.length > rubroIds.length || !unique(o.rubros) || o.rubros.some((r) => !rubroIds.includes(r))) f.rubros = "catálogo";

  if (!isStr(o.rubroOtro) || o.rubroOtro.length > LIMITS.rubroOtro) f.rubroOtro = "largo";
  else if (strList(o.rubros) && o.rubros.includes(OTHER_RUBRO) !== Boolean(o.rubroOtro.trim())) f.rubroOtro = "otro rubro";

  if (!strList(o.features) || o.features.length > 80 || !unique(o.features)) f.features = "formato";
  else if (!f.solutions && strList(o.solutions)) {
    const allowed = new Set([...featuresFor(o.solutions as SolutionId[]).map((x) => x.id), ADVICE]);
    if (o.features.some((x) => !allowed.has(x))) f.features = "no corresponde a las soluciones elegidas";
  }

  if (!isStr(o.otherNeeds) || o.otherNeeds.length > LIMITS.otherNeeds) f.otherNeeds = "largo";
  if (!isStr(o.name) || !o.name.trim() || o.name.length > LIMITS.name) f.name = "obligatorio";
  if (!isStr(o.business) || o.business.length > LIMITS.business) f.business = "largo";
  if (o.channel !== "whatsapp" && o.channel !== "email") f.channel = "canal";
  else if (!isStr(o.contact) || contactError(o.channel, o.contact)) f.contact = "formato";
  else if (o.channel === "whatsapp" && !/^\d+$/.test(o.contact)) f.contact = "sin normalizar";
  if (!isStr(o.notes) || o.notes.length > LIMITS.notes) f.notes = "largo";
  if (o.consent !== true) f.consent = "obligatorio";
  if (!isStr(o.reference) || (o.reference !== "" && !REF_RE.test(o.reference))) f.reference = "formato";
  if (!isStr(o.website)) f.website = "formato";
  if (o.captchaToken !== undefined && (!isStr(o.captchaToken) || o.captchaToken.length > 2048)) f.captchaToken = "formato";

  if (Object.keys(f).length) return { ok: false, fields: f };
  const v = o as unknown as QuotePayload;
  const value: QuotePayload = {
    ...v,
    rubroOtro: cleanText(v.rubroOtro),
    otherNeeds: cleanText(v.otherNeeds),
    name: cleanText(v.name),
    business: cleanText(v.business),
    contact: v.channel === "email" ? cleanText(v.contact).toLowerCase() : v.contact,
    notes: cleanText(v.notes),
  };
  return { ok: true, value, spam: v.website !== "" };
}

/** Códigos de respuesta del servidor (sin detalles internos). */
export type SubmitCode = "invalid" | "consent_required" | "rate_limited" | "captcha" | "unavailable" | "network";

/** Mensajes para la persona: qué pasó y qué puede hacer. Las respuestas se conservan. */
export const SUBMIT_MESSAGES: Record<SubmitCode, string> = {
  invalid: "Algunos datos no se pudieron validar. Revisalos y volvé a intentarlo.",
  consent_required: "Necesito tu consentimiento para guardar estos datos y contactarte.",
  rate_limited: "Recibí varias solicitudes seguidas desde tu conexión. Esperá unos minutos y volvé a intentarlo, o escribime por WhatsApp.",
  captcha: "No pude confirmar que la solicitud la envía una persona. Volvé a intentarlo.",
  unavailable: "No pude guardar tu solicitud en este momento. Tus respuestas siguen acá: volvé a intentarlo en unos minutos.",
  network: "No hay conexión o se cortó a mitad del envío. Tus respuestas siguen acá: revisá la conexión y volvé a intentarlo.",
};

/** Paso del cotizador donde se corrige cada campo. */
export const FIELD_STEP: Record<string, number> = {
  solutions: 0,
  rubros: 1,
  rubroOtro: 1,
  features: 2,
  otherNeeds: 2,
  name: 3,
  business: 3,
  channel: 3,
  contact: 3,
  notes: 3,
  consent: 4,
};
