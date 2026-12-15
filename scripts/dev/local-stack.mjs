#!/usr/bin/env node
/**
 * Entorno local de MC. para usar y probar la administración y el cotizador
 * con Supabase real (Postgres + Auth + API REST), sin cuentas ni costos.
 *
 *   npm run local:up       crea o inicia el entorno y aplica migraciones pendientes
 *   npm run local:admin    crea (o reinicia) la cuenta administradora de prueba
 *   npm run local:status   muestra el estado
 *   npm run local:unblock  libera el límite de solicitudes por origen (5 por hora)
 *   npm run local:down     detiene los contenedores (los datos se conservan)
 *   npm run local:destroy -- --si   elimina contenedores Y datos del entorno
 *
 * Diferencias con scripts/db/local.mjs (pruebas): este entorno PERSISTE los
 * datos (volumen propio) para poder enviar solicitudes y verlas después. Las
 * pruebas usan otra base, que se recrea vacía en cada corrida.
 *
 * Seguridad:
 *  - Solo opera sobre recursos con la etiqueta mc.portafolio=local-dev. Nunca
 *    toca contenedores de otros proyectos. No descarga imágenes.
 *  - Puertos solo en 127.0.0.1.
 *  - Los secretos (JWT, contraseñas de roles, sal) se generan al azar la
 *    primera vez y se guardan en supabase/.temp/dev-stack.json (ignorado por
 *    git). .env.local (ignorado) recibe la clave pública y las variables de
 *    servidor LOCALES. Nada de esto sirve fuera de esta máquina.
 *  - La contraseña de la administradora se genera al azar y se muestra UNA
 *    vez en la terminal; no se guarda en ningún archivo. Se puede elegir con
 *    la variable MC_ADMIN_PASSWORD (mínimo 12 caracteres).
 *  - Sin datos de prueba precargados: el entorno arranca vacío.
 */
import { spawnSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const LABEL_KEY = "mc.portafolio";
const LABEL_VALUE = "local-dev";
const LABEL = `${LABEL_KEY}=${LABEL_VALUE}`;
const NET = "mc-portafolio-dev-net";
const VOLUME = "mc-portafolio-dev-pgdata";
const DEV_PORT = process.env.MC_DEV_PORT ?? "5199";

const IMAGES = {
  db: "public.ecr.aws/supabase/postgres:17.12.0.006",
  auth: "public.ecr.aws/supabase/gotrue:v2.199.0",
  rest: "public.ecr.aws/supabase/postgrest:v16.5",
  mail: "public.ecr.aws/supabase/mailpit:v1.31.3",
};
const C = {
  db: "mc-portafolio-dev-db",
  auth: "mc-portafolio-dev-auth",
  rest: "mc-portafolio-dev-rest",
  mail: "mc-portafolio-dev-mail",
};
const PORTS = { db: 55442, auth: 55449, rest: 55448, mailUi: 55424 };
const STATE_FILE = join(ROOT, "supabase", ".temp", "dev-stack.json");
const ENV_FILE = join(ROOT, ".env.local");

const docker = (args, input) => spawnSync("docker", args, { encoding: "utf8", input, maxBuffer: 64 * 1024 * 1024 });
const must = (r, what) => {
  if (r.status !== 0) throw new Error(`${what}: ${(r.stderr || r.stdout || "").trim()}`);
  return r.stdout.trim();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function inspect(name) {
  const r = docker(["inspect", "--format", `{{.State.Status}}|{{index .Config.Labels "${LABEL_KEY}"}}`, name]);
  if (r.status !== 0) return null;
  const [status, label] = r.stdout.trim().split("|");
  return { status, ours: label === LABEL_VALUE };
}
function assertOurs(name) {
  const st = inspect(name);
  if (st && !st.ours) throw new Error(`Existe un contenedor ${name} que no pertenece a este proyecto: no se toca.`);
  return st;
}

function loadState() {
  if (existsSync(STATE_FILE)) return JSON.parse(readFileSync(STATE_FILE, "utf8"));
  const s = {
    pgPassword: randomBytes(18).toString("base64url"),
    rolePassword: randomBytes(18).toString("base64url"),
    jwtSecret: randomBytes(32).toString("hex"),
    salt: randomBytes(24).toString("base64url"),
  };
  mkdirSync(dirname(STATE_FILE), { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(s, null, 2));
  try {
    chmodSync(STATE_FILE, 0o600);
  } catch {
    /* Windows: permisos del perfil del usuario */
  }
  return s;
}

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function jwt(payload, secret) {
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64(payload);
  return `${head}.${body}.${createHmac("sha256", secret).update(`${head}.${body}`).digest("base64url")}`;
}
function keys(state) {
  // Claves locales de larga duración (como las del CLI de Supabase en local)
  const iat = 1765756800; // fijo: así las claves no cambian entre arranques
  const exp = iat + 10 * 365 * 24 * 3600;
  return {
    anon: jwt({ role: "anon", iss: "supabase-local", iat, exp }, state.jwtSecret),
    service: jwt({ role: "service_role", iss: "supabase-local", iat, exp }, state.jwtSecret),
  };
}

function sql(query, user = "postgres") {
  return must(docker(["exec", "-i", C.db, "psql", "-U", user, "-d", "postgres", "-At", "-v", "ON_ERROR_STOP=1", "-q"], query), "SQL");
}

async function waitDb() {
  for (let i = 0; i < 90; i++) {
    if (docker(["exec", C.db, "pg_isready", "-U", "postgres", "-h", "localhost"]).status === 0) {
      await sleep(1500); // la imagen reinicia una vez al terminar su inicialización
      if (docker(["exec", C.db, "psql", "-U", "postgres", "-Atc", "select 1"]).status === 0) return;
    }
    await sleep(1000);
  }
  throw new Error("La base local no respondió a tiempo");
}
async function waitHttp(url) {
  for (let i = 0; i < 60; i++) {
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

/** Aplica, en orden, las migraciones que todavía no se aplicaron en ESTA base. */
function migrate() {
  sql(`create schema if not exists mc_local;
       revoke all on schema mc_local from public;
       create table if not exists mc_local.applied_migrations (name text primary key, applied_at timestamptz not null default now());`);
  const applied = new Set(sql("select name from mc_local.applied_migrations").split(/\r?\n/).filter(Boolean));
  const dir = join(ROOT, "supabase", "migrations");
  const pending = readdirSync(dir).filter((f) => f.endsWith(".sql") && !applied.has(f)).sort();
  for (const f of pending) {
    const body = readFileSync(join(dir, f), "utf8");
    const r = docker(["exec", "-i", C.db, "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-q", "-1"], `${body}\ninsert into mc_local.applied_migrations (name) values ('${f}');\n`);
    if (r.status !== 0) throw new Error(`La migración ${f} falló:\n${r.stderr}`);
    console.log(`  ✓ ${f}`);
  }
  if (!pending.length) console.log("  ✓ migraciones al día");
}

function run(name, args) {
  const st = assertOurs(name);
  if (st?.status === "running") return;
  if (st) return void must(docker(["start", name]), `iniciar ${name}`);
  must(docker(["run", "-d", "--name", name, "--label", LABEL, "--network", NET, "--restart", "no", ...args]), `crear ${name}`);
}

function writeEnv(state) {
  const k = keys(state);
  const body = `# =============================================================================
# Generado por «npm run local:up». SOLO para esta máquina. Ignorado por git.
# Los valores son locales y aleatorios: no sirven para ningún proyecto real.
# =============================================================================

# Públicas (navegador): la URL es una ruta del mismo origen que el servidor de
# desarrollo reenvía a Auth y a la API locales (vite.config.ts).
VITE_SUPABASE_URL=/supabase
VITE_SUPABASE_ANON_KEY=${k.anon}
# El cotizador guarda solicitudes de verdad (en la base local)
VITE_INTAKE_ENABLED=true

# Solo servidor de desarrollo (proxy y recepción de solicitudes)
MC_LOCAL_AUTH_URL=http://127.0.0.1:${PORTS.auth}
MC_LOCAL_REST_URL=http://127.0.0.1:${PORTS.rest}
SUPABASE_REST_URL=http://127.0.0.1:${PORTS.rest}
SUPABASE_SERVICE_ROLE_KEY=${k.service}
INTAKE_ORIGIN_SALT=${state.salt}
`;
  writeFileSync(ENV_FILE, body);
}

async function up() {
  for (const [k, img] of Object.entries(IMAGES)) {
    if (docker(["image", "inspect", img]).status !== 0) throw new Error(`Falta la imagen ${img} (${k}). No se descarga automáticamente.`);
  }
  const state = loadState();
  if (docker(["network", "inspect", NET]).status !== 0) must(docker(["network", "create", "--label", LABEL, NET]), "crear la red");
  if (docker(["volume", "inspect", VOLUME]).status !== 0) must(docker(["volume", "create", "--label", LABEL, VOLUME]), "crear el volumen");

  run(C.db, ["--network-alias", "db", "-e", `POSTGRES_PASSWORD=${state.pgPassword}`, "-p", `127.0.0.1:${PORTS.db}:5432`, "-v", `${VOLUME}:/var/lib/postgresql/data`, IMAGES.db]);
  await waitDb();
  // Roles de servicio de ESTA base: Auth y la API se conectan con ellos
  sql(`alter role supabase_auth_admin with login password '${state.rolePassword}'; alter role authenticator with login password '${state.rolePassword}';`, "supabase_admin");
  console.log("Migraciones:");
  migrate();

  run(C.mail, ["--network-alias", "mail", "-p", `127.0.0.1:${PORTS.mailUi}:8025`, IMAGES.mail]);
  const site = `http://localhost:${DEV_PORT}`;
  run(C.auth, [
    "-p", `127.0.0.1:${PORTS.auth}:9999`,
    "-e", "GOTRUE_API_HOST=0.0.0.0", "-e", "PORT=9999",
    // Los enlaces de los correos pasan por el servidor de desarrollo (mismo origen)
    "-e", `API_EXTERNAL_URL=${site}/supabase/auth/v1`,
    "-e", "GOTRUE_DB_DRIVER=postgres",
    "-e", `GOTRUE_DB_DATABASE_URL=postgres://supabase_auth_admin:${state.rolePassword}@db:5432/postgres?search_path=auth`,
    "-e", `GOTRUE_SITE_URL=${site}`,
    "-e", "GOTRUE_URI_ALLOW_LIST=http://localhost:*/**,http://127.0.0.1:*/**",
    "-e", "GOTRUE_DISABLE_SIGNUP=true",
    "-e", "GOTRUE_EXTERNAL_EMAIL_ENABLED=true",
    "-e", "GOTRUE_MAILER_AUTOCONFIRM=true",
    "-e", "GOTRUE_SMTP_HOST=mail", "-e", "GOTRUE_SMTP_PORT=1025",
    "-e", "GOTRUE_SMTP_ADMIN_EMAIL=no-responder@ejemplo.test", "-e", "GOTRUE_SMTP_SENDER_NAME=MC. (local)",
    "-e", `GOTRUE_JWT_SECRET=${state.jwtSecret}`,
    "-e", "GOTRUE_JWT_EXP=3600",
    "-e", "GOTRUE_JWT_AUD=authenticated",
    "-e", "GOTRUE_JWT_ADMIN_ROLES=service_role",
    "-e", "GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated",
    "-e", "GOTRUE_SECURITY_REFRESH_TOKEN_ROTATION_ENABLED=true",
    "-e", "GOTRUE_SECURITY_REFRESH_TOKEN_REUSE_INTERVAL=10",
    "-e", "GOTRUE_PASSWORD_MIN_LENGTH=12",
    IMAGES.auth,
  ]);
  run(C.rest, [
    "-p", `127.0.0.1:${PORTS.rest}:3000`,
    "-e", `PGRST_DB_URI=postgres://authenticator:${state.rolePassword}@db:5432/postgres`,
    "-e", "PGRST_DB_SCHEMAS=public",
    "-e", "PGRST_DB_ANON_ROLE=anon",
    "-e", `PGRST_JWT_SECRET=${state.jwtSecret}`,
    "-e", "PGRST_DB_USE_LEGACY_GUCS=false",
    IMAGES.rest,
  ]);
  await waitHttp(`http://127.0.0.1:${PORTS.auth}/health`);
  await waitHttp(`http://127.0.0.1:${PORTS.rest}/`);
  // La API relee el esquema (por si hubo migraciones nuevas)
  docker(["kill", "-s", "SIGUSR1", C.rest]);
  writeEnv(state);

  const admins = Number(sql("select count(*) from public.admin_users where active"));
  console.log(`
Entorno local listo.
  App:         npm run dev  →  ${site}/#/lab/acceso
  Correo:      http://127.0.0.1:${PORTS.mailUi}  (recuperación de contraseña, solo local)
  Variables:   .env.local (reiniciá «npm run dev» si estaba abierto)
  ${admins ? `Cuentas administradoras activas: ${admins}.` : "Todavía no hay administradora: npm run local:admin"}`);
}

async function admin() {
  const state = loadState();
  if (inspect(C.auth)?.status !== "running") throw new Error("Primero: npm run local:up");
  const args = process.argv.slice(3);
  const opt = (name, def) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : def;
  };
  const common = args.includes("--sin-permiso");
  const email = (opt("--email", common ? "sin-permiso@ejemplo.test" : "admin@ejemplo.test") ?? "").toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Correo inválido");
  const chosen = process.env.MC_ADMIN_PASSWORD;
  if (chosen !== undefined && chosen.length < 12) throw new Error("MC_ADMIN_PASSWORD necesita al menos 12 caracteres.");
  const password = chosen ?? randomBytes(15).toString("base64url");
  const service = keys(state).service;
  const authUrl = `http://127.0.0.1:${PORTS.auth}`;
  const headers = { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json" };

  const existing = sql(`select id from auth.users where email = '${email.replace(/'/g, "''")}'`);
  let id = existing;
  if (existing) {
    const r = await fetch(`${authUrl}/admin/users/${existing}`, { method: "PUT", headers, body: JSON.stringify({ password, email_confirm: true }) });
    if (!r.ok) throw new Error(`No se pudo actualizar la cuenta: ${r.status}`);
  } else {
    const r = await fetch(`${authUrl}/admin/users`, { method: "POST", headers, body: JSON.stringify({ email, password, email_confirm: true }) });
    if (!r.ok) throw new Error(`No se pudo crear la cuenta: ${r.status} ${await r.text()}`);
    id = (await r.json()).id;
  }
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("Respuesta inesperada de Auth");
  if (common) {
    sql(`delete from public.admin_users where user_id = '${id}';`);
  } else {
    sql(`insert into public.admin_users (user_id, display_name) values ('${id}', 'Administradora (local)')
         on conflict (user_id) do update set active = true;`);
  }
  console.log(`
Cuenta ${common ? "SIN permiso de administración" : "administradora"} lista (solo en este entorno local).
  Correo:      ${email}
  Contraseña:  ${chosen ? "(la de MC_ADMIN_PASSWORD)" : password}
${chosen ? "" : "\n  Se muestra una sola vez y no se guarda. Para cambiarla, volvé a correr este comando.\n"}`);
}

/** Libera el límite por origen del cotizador (solo en este entorno local). */
function unblock() {
  if (inspect(C.db)?.status !== "running") throw new Error("Primero: npm run local:up");
  const n = sql("with d as (delete from public.intake_attempts returning 1) select count(*) from d");
  console.log(`Límite del cotizador liberado (${n} intentos borrados).`);
}

function status() {
  for (const [k, name] of Object.entries(C)) {
    const st = inspect(name);
    console.log(`${k.padEnd(5)} ${name.padEnd(24)} ${st ? `${st.status}${st.ours ? "" : " (AJENO)"}` : "no existe"}`);
  }
  console.log(`.env.local  ${existsSync(ENV_FILE) ? "presente" : "falta (npm run local:up)"}`);
}

function down() {
  for (const name of [C.rest, C.auth, C.mail, C.db]) {
    const st = assertOurs(name);
    if (st?.status === "running") must(docker(["stop", name]), `detener ${name}`);
  }
  console.log("Entorno local detenido. Los datos se conservan (npm run local:up para retomar).");
}

function destroy() {
  if (!process.argv.includes("--si")) throw new Error("Esto borra las solicitudes y cuentas locales. Confirmá con: npm run local:destroy -- --si");
  for (const name of [C.rest, C.auth, C.mail, C.db]) {
    const st = assertOurs(name);
    if (st) must(docker(["rm", "-f", name]), `eliminar ${name}`);
  }
  const vol = docker(["volume", "inspect", "--format", `{{index .Labels "${LABEL_KEY}"}}`, VOLUME]);
  if (vol.status === 0 && vol.stdout.trim() === LABEL_VALUE) must(docker(["volume", "rm", VOLUME]), "eliminar el volumen");
  const net = docker(["network", "inspect", "--format", `{{index .Labels "${LABEL_KEY}"}}`, NET]);
  if (net.status === 0 && net.stdout.trim() === LABEL_VALUE) must(docker(["network", "rm", NET]), "eliminar la red");
  console.log("Entorno local eliminado. .env.local y supabase/.temp/dev-stack.json quedan (podés borrarlos).");
}

const cmd = process.argv[2];
const commands = { up, admin, status, down, destroy, unblock };
try {
  if (!commands[cmd]) {
    console.log("Uso: node scripts/dev/local-stack.mjs <up|admin|status|unblock|down|destroy>");
    process.exitCode = 1;
  } else await commands[cmd]();
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
