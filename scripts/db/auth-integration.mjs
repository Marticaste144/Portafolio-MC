#!/usr/bin/env node
/**
 * Prueba de integración real de autenticación y permisos, 100 % local:
 *   Postgres (Supabase) + GoTrue (Supabase Auth) + PostgREST, en contenedores
 *   propios de este proyecto y en una red Docker propia.
 *
 * Verifica con JWT reales firmados por Auth (no simulados):
 *  - registro público deshabilitado; contraseñas guardadas con bcrypt;
 *  - inicio de sesión correcto/incorrecto sin enumeración;
 *  - RLS a través de la API REST para anon, cuenta común y administradora;
 *  - tokens adulterados o vencidos rechazados; renovación y cierre de sesión.
 *
 * Usa solo imágenes ya descargadas. No crea nada remoto. Las cuentas son
 * ficticias y sus contraseñas se generan al azar en cada corrida (no se
 * guardan). Al terminar elimina sus contenedores y su red.
 *
 *   node scripts/db/auth-integration.mjs
 */
import { spawnSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { createAuthClient } from "../../src/lab/auth/client.ts";

const DB = process.env.MC_DB_CONTAINER ?? "mc-portafolio-db-local";
const NET = "mc-portafolio-net-local";
const AUTH_C = "mc-portafolio-auth-local";
const REST_C = "mc-portafolio-rest-local";
const LABEL = "mc.portafolio=local-tests";
const GOTRUE = "public.ecr.aws/supabase/gotrue:v2.199.0";
const POSTGREST = "public.ecr.aws/supabase/postgrest:v16.5";
const AUTH_PORT = 55499;
const REST_PORT = 55498;

const sh = (args, input) => spawnSync("docker", args, { encoding: "utf8", input, maxBuffer: 32 * 1024 * 1024 });
const must = (r, what) => {
  if (r.status !== 0) throw new Error(`${what}: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout.trim();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = (q, user = "postgres") => must(sh(["exec", "-i", DB, "psql", "-U", user, "-d", "postgres", "-At", "-v", "ON_ERROR_STOP=1", "-q"], q), "SQL");
const ours = (name) => sh(["inspect", "--format", '{{index .Config.Labels "mc.portafolio"}}', name]).stdout.trim() === "local-tests";

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function jwt(payload, secret) {
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64(payload);
  return `${head}.${body}.${createHmac("sha256", secret).update(`${head}.${body}`).digest("base64url")}`;
}

function cleanup() {
  for (const c of [AUTH_C, REST_C]) if (ours(c)) sh(["rm", "-f", c]);
  if (sh(["network", "inspect", NET]).status === 0) {
    sh(["network", "disconnect", NET, DB]);
    sh(["network", "rm", NET]);
  }
}

let passed = 0;
let failed = 0;
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ ${name}\n      ${e instanceof Error ? e.message : e}`);
  }
}
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

async function waitHttp(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return;
    } catch {
      /* todavía no */
    }
    await sleep(1000);
  }
  throw new Error(`No respondió: ${url}`);
}

async function main() {
  for (const img of [GOTRUE, POSTGREST]) if (sh(["image", "inspect", img]).status !== 0) throw new Error(`Falta la imagen ${img} (no se descarga automáticamente).`);
  if (!ours(DB)) throw new Error(`Primero: node scripts/db/local.mjs reset (contenedor ${DB}).`);

  cleanup();
  const secret = randomBytes(32).toString("hex");
  const dbPass = randomBytes(18).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const anonKey = jwt({ role: "anon", iss: "supabase", iat: now, exp: now + 3600 }, secret);
  const serviceKey = jwt({ role: "service_role", iss: "supabase", iat: now, exp: now + 3600 }, secret);

  // Contraseñas efímeras para los roles de servicio de ESTA base local
  // (roles reservados: solo el superusuario del contenedor puede cambiarlos)
  sql(`alter role supabase_auth_admin with login password '${dbPass}'; alter role authenticator with login password '${dbPass}';`, "supabase_admin");
  must(sh(["network", "create", "--label", LABEL, NET]), "crear la red");
  must(sh(["network", "connect", "--alias", "db", NET, DB]), "conectar la base");

  must(
    sh([
      "run", "-d", "--name", AUTH_C, "--label", LABEL, "--network", NET, "-p", `127.0.0.1:${AUTH_PORT}:9999`,
      "-e", "GOTRUE_API_HOST=0.0.0.0", "-e", "PORT=9999",
      "-e", `API_EXTERNAL_URL=http://127.0.0.1:${AUTH_PORT}`,
      "-e", "GOTRUE_DB_DRIVER=postgres",
      "-e", `GOTRUE_DB_DATABASE_URL=postgres://supabase_auth_admin:${dbPass}@db:5432/postgres?search_path=auth`,
      "-e", "GOTRUE_SITE_URL=http://localhost:5199",
      "-e", "GOTRUE_DISABLE_SIGNUP=true",
      "-e", "GOTRUE_EXTERNAL_EMAIL_ENABLED=true",
      "-e", "GOTRUE_MAILER_AUTOCONFIRM=true",
      "-e", `GOTRUE_JWT_SECRET=${secret}`,
      "-e", "GOTRUE_JWT_EXP=3600",
      "-e", "GOTRUE_JWT_AUD=authenticated",
      "-e", "GOTRUE_JWT_ADMIN_ROLES=service_role",
      "-e", "GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated",
      "-e", "GOTRUE_SECURITY_REFRESH_TOKEN_ROTATION_ENABLED=true",
      "-e", "GOTRUE_SECURITY_REFRESH_TOKEN_REUSE_INTERVAL=0",
      "-e", "GOTRUE_PASSWORD_MIN_LENGTH=12",
      GOTRUE,
    ]),
    "iniciar Auth",
  );
  must(
    sh([
      "run", "-d", "--name", REST_C, "--label", LABEL, "--network", NET, "-p", `127.0.0.1:${REST_PORT}:3000`,
      "-e", `PGRST_DB_URI=postgres://authenticator:${dbPass}@db:5432/postgres`,
      "-e", "PGRST_DB_SCHEMAS=public",
      "-e", "PGRST_DB_ANON_ROLE=anon",
      "-e", `PGRST_JWT_SECRET=${secret}`,
      "-e", "PGRST_DB_USE_LEGACY_GUCS=false",
      POSTGREST,
    ]),
    "iniciar la API REST",
  );
  await waitHttp(`http://127.0.0.1:${AUTH_PORT}/health`);
  await waitHttp(`http://127.0.0.1:${REST_PORT}/`);

  // Simula el gateway de Supabase: /auth/v1 → Auth, /rest/v1 → PostgREST
  const BASE = "http://127.0.0.1:55400";
  const route = (url) => url.replace(`${BASE}/auth/v1`, `http://127.0.0.1:${AUTH_PORT}`).replace(`${BASE}/rest/v1`, `http://127.0.0.1:${REST_PORT}`);
  const gw = (url, init) => fetch(route(String(url)), init);
  const client = createAuthClient({ url: BASE, anonKey }, gw);
  const rest = (path, token, init = {}) =>
    gw(`${BASE}/rest/v1${path}`, { ...init, headers: { apikey: anonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) } });

  // Cuentas ficticias creadas con la API de administración (clave de servicio, solo en este script)
  const adminPass = randomBytes(16).toString("base64url");
  const userPass = randomBytes(16).toString("base64url");
  const createUser = async (email, password) => {
    const r = await gw(`${BASE}/auth/v1/admin/users`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, email_confirm: true }),
    });
    const text = await r.text();
    assert(r.ok, `crear ${email}: ${r.status} ${text}`);
    return JSON.parse(text).id;
  };
  const adminId = await createUser("admin.integracion@ejemplo.test", adminPass);
  const userId = await createUser("comun.integracion@ejemplo.test", userPass);
  sql(`insert into public.admin_users (user_id, display_name) values ('${adminId}', 'Administradora de integración');`);

  console.log("\nAutenticación real (GoTrue) y permisos por la API (PostgREST):");

  await check("el registro público está deshabilitado", async () => {
    const r = await gw(`${BASE}/auth/v1/signup`, { method: "POST", headers: { apikey: anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ email: "intruso@ejemplo.test", password: "una-clave-cualquiera" }) });
    assert(r.status >= 400 && r.status < 500, `respondió ${r.status}`);
    assert(sql("select count(*) from auth.users where email = 'intruso@ejemplo.test'") === "0", "se creó la cuenta");
  });

  await check("las contraseñas se guardan con bcrypt, nunca en claro", async () => {
    const h = sql("select encrypted_password from auth.users where email = 'admin.integracion@ejemplo.test'");
    assert(/^\$2[aby]\$\d{2}\$/.test(h), "no es bcrypt");
    assert(!h.includes(adminPass), "contiene la clave");
  });

  let admin;
  await check("inicio de sesión correcto con el cliente del frontend", async () => {
    admin = await client.signIn("Admin.Integracion@ejemplo.test", adminPass);
    assert(admin.user.id === adminId, "otro usuario");
  });

  await check("clave incorrecta y correo inexistente responden igual (sin enumeración)", async () => {
    const a = await gw(`${BASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ email: "admin.integracion@ejemplo.test", password: "incorrecta-123456" }) });
    const b = await gw(`${BASE}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ email: "no.existe@ejemplo.test", password: "incorrecta-123456" }) });
    assert(a.status === b.status, `${a.status} vs ${b.status}`);
    assert((await a.text()) === (await b.text()), "mensajes distintos");
    let kind = "";
    await client.signIn("admin.integracion@ejemplo.test", "incorrecta-123456").catch((e) => (kind = e.kind));
    assert(kind === "credentials", kind);
  });

  await check("la base reconoce a la administradora (RLS sobre admin_users)", async () => {
    assert((await client.isAdmin(admin)) === true, "no es admin");
  });

  let comun;
  await check("una cuenta común inicia sesión pero no es administradora", async () => {
    comun = await client.signIn("comun.integracion@ejemplo.test", userPass);
    assert((await client.isAdmin(comun)) === false, "aparece como admin");
  });

  await check("anon: no lee solicitudes ni clientes por la API", async () => {
    for (const t of ["leads", "clients", "payments", "audit_log"]) {
      const r = await rest(`/${t}?select=id`, anonKey);
      assert(r.status === 401 || r.status === 403, `${t}: ${r.status}`);
    }
  });

  await check("anon: lee solo el portafolio publicado", async () => {
    const rows = await (await rest("/portfolio_projects?select=slug", anonKey)).json();
    assert(JSON.stringify(rows) === JSON.stringify([{ slug: "proyecto-publicado-de-prueba" }]), JSON.stringify(rows));
  });

  await check("anon: no puede insertar solicitudes ni llamar al ingreso del cotizador", async () => {
    const a = await rest("/leads", anonKey, { method: "POST", body: JSON.stringify({ contact_name: "X", contact_channel: "email", contact_value: "x@ejemplo.test", solutions: ["web"], consent_given: true, consent_at: new Date().toISOString(), consent_text_version: "v" }) });
    assert(a.status === 401 || a.status === 403, `insert ${a.status}`);
    const b = await rest("/rpc/submit_quote_request", anonKey, { method: "POST", body: JSON.stringify({ payload: {}, origin_hash: "a".repeat(64) }) });
    assert(b.status === 401 || b.status === 403 || b.status === 404, `rpc ${b.status}`);
  });

  await check("cuenta común: ve cero solicitudes y no puede crear clientes", async () => {
    const rows = await (await rest("/leads?select=id", comun.accessToken)).json();
    assert(Array.isArray(rows) && rows.length === 0, JSON.stringify(rows));
    const c = await rest("/clients", comun.accessToken, { method: "POST", body: JSON.stringify({ name: "Intruso" }) });
    assert(c.status === 401 || c.status === 403, `${c.status}`);
  });

  await check("cuenta común: no puede darse de alta como administradora", async () => {
    const r = await rest("/admin_users", comun.accessToken, { method: "POST", body: JSON.stringify({ user_id: userId, display_name: "Intrusa" }) });
    assert(r.status === 401 || r.status === 403, `${r.status}`);
    assert(sql(`select count(*) from public.admin_users where user_id = '${userId}'`) === "0", "se dio de alta");
  });

  await check("administradora: lee solicitudes y crea un cliente", async () => {
    const rows = await (await rest("/leads?select=id", admin.accessToken)).json();
    assert(Array.isArray(rows) && rows.length >= 1, JSON.stringify(rows));
    const c = await rest("/clients", admin.accessToken, { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ name: "Cliente de integración (ficticio)" }) });
    assert(c.status === 201, `${c.status}`);
    assert(sql("select actor_id from public.audit_log where table_name = 'clients' order by id desc limit 1") === adminId, "auditoría sin autora");
  });

  await check("service_role (solo servidor): el ingreso del cotizador funciona", async () => {
    const r = await gw(`${BASE}/rest/v1/rpc/submit_quote_request`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ payload: { submissionKey: crypto.randomUUID(), solutions: ["web"], rubros: [], features: [], name: "Ficticia", channel: "email", contact: "ficticia@ejemplo.test", consent: true }, origin_hash: "b".repeat(64) }),
    });
    const body = await r.json();
    assert(r.ok && body.ok === true, JSON.stringify(body));
  });

  await check("un token adulterado (firma inválida) se rechaza", async () => {
    const [h, p] = comun.accessToken.split(".");
    const payload = JSON.parse(Buffer.from(p, "base64url").toString());
    const forged = `${h}.${b64({ ...payload, sub: adminId })}.${comun.accessToken.split(".")[2]}`;
    const r = await rest("/leads?select=id", forged);
    assert(r.status === 401, `${r.status}`);
  });

  await check("un token vencido se rechaza", async () => {
    const expired = jwt({ sub: adminId, role: "authenticated", aud: "authenticated", exp: now - 60, iat: now - 3600 }, secret);
    const r = await rest("/leads?select=id", expired);
    assert(r.status === 401, `${r.status}`);
  });

  await check("rotación: un token de renovación reutilizado revoca toda la familia", async () => {
    // GoTrue acepta el token inmediatamente anterior (devuelve el vigente) por si
    // el cliente perdió la respuesta; reutilizar uno más viejo es un robo probable.
    const s0 = await client.signIn("admin.integracion@ejemplo.test", adminPass);
    const s1 = await client.refresh(s0.refreshToken);
    const s2 = await client.refresh(s1.refreshToken);
    assert(s2.refreshToken !== s1.refreshToken && s1.refreshToken !== s0.refreshToken, "no rotó");
    let kind = "";
    await client.refresh(s0.refreshToken).catch((e) => (kind = e.kind));
    assert(kind === "expired", `el token viejo sirvió (${kind || "ok"})`);
    kind = "";
    await client.refresh(s2.refreshToken).catch((e) => (kind = e.kind));
    assert(kind === "expired", `la familia no se revocó (${kind || "ok"})`);
  });

  await check("cerrar sesión revoca la renovación en el servidor", async () => {
    const s = await client.signIn("admin.integracion@ejemplo.test", adminPass);
    await client.signOut(s.accessToken);
    let kind = "";
    await client.refresh(s.refreshToken).catch((e) => (kind = e.kind));
    assert(kind === "expired", `siguió renovando (${kind || "ok"})`);
  });

  console.log(`\nIntegración: ${passed} ok, ${failed} con fallas`);
  if (failed) process.exitCode = 1;
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => {
    if (process.env.MC_KEEP_STACK !== "1") cleanup();
  });
