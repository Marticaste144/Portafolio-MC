import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY, type Answers } from "../../src/lab/cotizador/logic.ts";
import { buildPayload } from "../../src/lab/cotizador/submission.ts";
import { handleSolicitud, intakeEnv, type IntakeEnv } from "../../server/solicitudes.ts";

const answers: Answers = {
  ...EMPTY,
  solutions: ["gestion"],
  rubros: ["salud"],
  features: ["agenda"],
  name: "Ana Ficticia",
  channel: "email",
  contact: "ana@ejemplo.test",
  consent: true,
};
const payload = () => buildPayload(answers, { submissionKey: crypto.randomUUID() });
const ENV: IntakeEnv = { restUrl: "http://db.local/rest/v1", serviceKey: "clave-servicio-ficticia", salt: "sal-ficticia" };

interface Call {
  url: string;
  init: RequestInit;
}
function fakeFetch(respond: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const f = (async (url: string | URL | Request, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    return respond(String(url), init);
  }) as typeof fetch;
  return { f, calls };
}
const dbOk = () => fakeFetch(() => Response.json({ ok: true, duplicate: false }));

function req(body: unknown, opts: { method?: string; type?: string; origin?: string | null; raw?: string } = {}) {
  const headers = new Headers({ host: "portafolio.local" });
  if (opts.type !== "") headers.set("content-type", opts.type ?? "application/json");
  if (opts.origin !== null) headers.set("origin", opts.origin ?? "http://portafolio.local");
  return new Request("http://portafolio.local/api/solicitudes", {
    method: opts.method ?? "POST",
    headers,
    body: opts.method === "GET" ? undefined : (opts.raw ?? JSON.stringify(body)),
  });
}
const run = (r: Request, env = ENV, f = dbOk().f, ip = "203.0.113.7") => handleSolicitud(r, env, { fetch: f, clientIp: ip });

test("solicitud válida: se guarda con la clave de servicio y sin la IP", async () => {
  const db = dbOk();
  const res = await run(req(payload()), ENV, db.f);
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(db.calls.length, 1);
  const call = db.calls[0];
  assert.equal(call.url, "http://db.local/rest/v1/rpc/submit_quote_request");
  const headers = call.init.headers as Record<string, string>;
  assert.equal(headers.Authorization, "Bearer clave-servicio-ficticia");
  const sent = JSON.parse(String(call.init.body));
  assert.match(sent.origin_hash, /^[a-f0-9]{64}$/);
  assert.ok(!String(call.init.body).includes("203.0.113.7"), "la IP nunca viaja a la base");
  assert.equal("website" in sent.payload, false, "el campo trampa no se guarda");
  assert.equal("captchaToken" in sent.payload, false, "el token del CAPTCHA no se guarda");
});

test("el hash de origen es estable por IP y distinto entre IPs (límite sin guardar IPs)", async () => {
  const hashes: string[] = [];
  for (const ip of ["198.51.100.1", "198.51.100.1", "198.51.100.2"]) {
    const db = dbOk();
    await run(req(payload()), ENV, db.f, ip);
    hashes.push(JSON.parse(String(db.calls[0].init.body)).origin_hash);
  }
  assert.equal(hashes[0], hashes[1]);
  assert.notEqual(hashes[0], hashes[2]);
});

test("solo POST con JSON desde el propio sitio", async () => {
  const db = dbOk();
  assert.equal((await run(req(null, { method: "GET" }), ENV, db.f)).status, 405);
  assert.equal((await run(req(payload(), { type: "text/plain" }), ENV, db.f)).status, 415);
  assert.equal((await run(req(payload(), { origin: "https://otro-sitio.example" }), ENV, db.f)).status, 403);
  assert.equal((await run(req(payload(), { origin: null }), ENV, db.f)).status, 403);
  assert.equal((await run(req(payload(), { origin: "https://otro-sitio.example" }), { ...ENV, allowedOrigins: "https://otro-sitio.example" }, db.f)).status, 201);
  assert.equal(db.calls.length, 1, "los rechazados no llegan a la base");
});

test("límites de tamaño y JSON inválido", async () => {
  const db = dbOk();
  const big = { ...payload(), notes: "x".repeat(20000) };
  assert.equal((await run(req(big), ENV, db.f)).status, 413);
  assert.equal((await run(req(null, { raw: "{no es json" }), ENV, db.f)).status, 400);
  assert.equal(db.calls.length, 0);
});

test("validación estricta y respuestas genéricas (sin detalles internos)", async () => {
  const db = dbOk();
  const res = await run(req({ ...payload(), solutions: ["hackear"] }), ENV, db.f);
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { ok: false, code: "invalid" });
  const consent = await run(req({ ...payload(), consent: false }), ENV, db.f);
  assert.deepEqual(await consent.json(), { ok: false, code: "consent_required" });
  assert.equal(db.calls.length, 0);
});

test("campo trampa completado: se rechaza sin tocar la base", async () => {
  const db = dbOk();
  const res = await run(req({ ...payload(), website: "https://spam.example" }), ENV, db.f);
  assert.equal(res.status, 400);
  assert.equal(db.calls.length, 0);
});

test("CAPTCHA: si está configurado, se verifica antes de guardar", async () => {
  const env = { ...ENV, turnstileSecret: "secreto-ficticio" };
  const failing = fakeFetch((url) => (url.includes("turnstile") ? Response.json({ success: false }) : Response.json({ ok: true })));
  const r1 = await run(req({ ...payload(), captchaToken: "token" }), env, failing.f);
  assert.deepEqual(await r1.json(), { ok: false, code: "captcha" });
  assert.equal(failing.calls.length, 1, "no llegó a la base");
  const noToken = fakeFetch(() => Response.json({ success: true }));
  assert.equal((await run(req(payload()), env, noToken.f)).status, 400);
  const passing = fakeFetch((url) => (url.includes("turnstile") ? Response.json({ success: true }) : Response.json({ ok: true, duplicate: false })));
  const r2 = await run(req({ ...payload(), captchaToken: "token" }), env, passing.f);
  assert.equal(r2.status, 201);
  assert.match(passing.calls[0].url, /challenges\.cloudflare\.com\/turnstile\/v0\/siteverify$/);
  assert.match(String(passing.calls[0].init.body), /secret=secreto-ficticio/);
});

test("respuestas de la base: límite, duplicado y fallas", async () => {
  const limited = await run(req(payload()), ENV, fakeFetch(() => Response.json({ ok: false, code: "rate_limited" })).f);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "600");
  const dup = await run(req(payload()), ENV, fakeFetch(() => Response.json({ ok: true, duplicate: true })).f);
  assert.equal(dup.status, 201, "un reintento recibe la misma respuesta exitosa");
  const down = await run(req(payload()), ENV, fakeFetch(() => Promise.reject(new Error("ECONNREFUSED"))).f);
  assert.deepEqual([down.status, await down.json()], [503, { ok: false, code: "unavailable" }]);
  const err = await run(req(payload()), ENV, fakeFetch(() => new Response("error interno con detalles", { status: 500 })).f);
  const body = await err.text();
  assert.equal(err.status, 503);
  assert.ok(!body.includes("detalles"), "no se filtran mensajes internos");
});

test("sin configuración del servidor: no disponible (y nunca guarda a medias)", async () => {
  const db = dbOk();
  const res = await run(req(payload()), intakeEnv({}), db.f);
  assert.equal(res.status, 503);
  assert.equal(db.calls.length, 0);
  assert.deepEqual(intakeEnv({ SUPABASE_URL: "https://x.supabase.co/" }).restUrl, "https://x.supabase.co/rest/v1");
});
