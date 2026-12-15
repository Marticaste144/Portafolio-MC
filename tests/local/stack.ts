import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

/** Utilidades para las pruebas contra el entorno local real (npm run local:up). */

const DB = "mc-portafolio-dev-db";
export const DOMAIN = "pruebas-locales.test";
export const LEAD_PREFIX = "Prueba local";

function readEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = m[2];
  }
  return out;
}

export const env = readEnv();
const local = (u: string | undefined) => !!u && /^http:\/\/127\.0\.0\.1:\d+/.test(u);
if (!local(env.MC_LOCAL_AUTH_URL) || !local(env.SUPABASE_REST_URL)) {
  throw new Error(".env.local no apunta al entorno local (127.0.0.1). Corré npm run local:up.");
}

/** SQL como postgres dentro del contenedor local (solo el de este proyecto). */
export function sql(query: string): string {
  const r = spawnSync("docker", ["exec", "-i", DB, "psql", "-U", "postgres", "-d", "postgres", "-At", "-v", "ON_ERROR_STOP=1", "-q"], {
    input: query,
    encoding: "utf8",
  });
  if (r.status !== 0) throw new Error(`SQL: ${r.stderr}`);
  return r.stdout.trim();
}

/** Crea una cuenta temporal confirmada con la API de administración de Auth. */
export async function createUser(name: string, admin: boolean) {
  const email = `${name}-${randomBytes(3).toString("hex")}@${DOMAIN}`;
  const password = randomBytes(18).toString("base64url");
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(`${env.MC_LOCAL_AUTH_URL}/admin/users`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  if (!r.ok) throw new Error(`Auth admin: ${r.status}`);
  const id = ((await r.json()) as { id: string }).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("id inesperado");
  if (admin) sql(`insert into public.admin_users (user_id, display_name) values ('${id}', 'Prueba local');`);
  return { id, email, password };
}

export function cleanup() {
  sql(`
    delete from public.leads where contact_name like '${LEAD_PREFIX}%';
    delete from public.admin_users where user_id in (select id from auth.users where email like '%@${DOMAIN}');
    delete from auth.users where email like '%@${DOMAIN}';
    delete from public.intake_attempts;
  `);
}

export const leadsNamed = (name: string) =>
  sql(`select contact_channel || '|' || contact_value || '|' || array_to_string(solutions, ',') || '|' || array_to_string(rubros, ',') || '|' || status || '|' || coalesce(reference_label, '') || '|' || consent_given
       from public.leads where contact_name = '${name.replace(/'/g, "''")}'`)
    .split("\n")
    .filter(Boolean);
