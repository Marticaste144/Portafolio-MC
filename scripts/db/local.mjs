#!/usr/bin/env node
/**
 * Base de datos local de MC. para migraciones y pruebas, sin costo y sin
 * recursos remotos. Usa Docker y la imagen de Postgres de Supabase (trae el
 * esquema auth, los roles anon/authenticated/service_role y pgTAP).
 *
 *   node scripts/db/local.mjs up       crea o inicia el contenedor
 *   node scripts/db/local.mjs reset    lo recrea vacío y aplica migraciones + datos de prueba
 *   node scripts/db/local.mjs test     reset + pruebas SQL (pgTAP)
 *   node scripts/db/local.mjs psql     abre una consola SQL
 *   node scripts/db/local.mjs down     detiene y elimina el contenedor
 *
 * Seguridad:
 *  - Solo toca el contenedor MC_DB_CONTAINER y verifica su etiqueta antes de
 *    eliminarlo. Nunca opera sobre contenedores de otros proyectos.
 *  - Escucha solo en 127.0.0.1. La contraseña se genera en cada creación y
 *    no se guarda en ningún archivo.
 *  - Datos de prueba ficticios.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CONTAINER = process.env.MC_DB_CONTAINER ?? "mc-portafolio-db-local";
const LABEL = "mc.portafolio=local-tests";
const IMAGE = process.env.MC_DB_IMAGE ?? "public.ecr.aws/supabase/postgres:17.12.0.006";
const PORT = process.env.MC_DB_PORT ?? "55432";

function docker(args, opts = {}) {
  const r = spawnSync("docker", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...opts });
  if (r.error) throw r.error;
  return r;
}

function must(r, what) {
  if (r.status !== 0) {
    process.stderr.write(r.stderr || r.stdout || "");
    throw new Error(`Falló: ${what}`);
  }
  return r.stdout;
}

function containerState() {
  const r = docker(["inspect", "--format", '{{.State.Status}}|{{index .Config.Labels "mc.portafolio"}}', CONTAINER]);
  if (r.status !== 0) return null;
  const [status, label] = r.stdout.trim().split("|");
  return { status, ours: `mc.portafolio=${label}` === LABEL };
}

function imageAvailable() {
  return docker(["image", "inspect", IMAGE]).status === 0;
}

function sleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function waitReady() {
  for (let i = 0; i < 90; i++) {
    const r = docker(["exec", CONTAINER, "pg_isready", "-U", "postgres", "-h", "localhost"]);
    if (r.status === 0) {
      // La imagen reinicia una vez al terminar su inicialización
      sleep(1500);
      if (docker(["exec", CONTAINER, "psql", "-U", "postgres", "-Atc", "select 1"]).status === 0) return;
    }
    sleep(1000);
  }
  throw new Error("La base local no respondió a tiempo");
}

function up() {
  const st = containerState();
  if (st && !st.ours) throw new Error(`Existe un contenedor ${CONTAINER} que no pertenece a este proyecto: no se toca.`);
  if (st?.status === "running") return;
  if (st) {
    must(docker(["start", CONTAINER]), "iniciar el contenedor");
  } else {
    if (!imageAvailable()) {
      throw new Error(`La imagen ${IMAGE} no está descargada. No se descarga nada automáticamente: ver docs/arquitectura/entorno-local.md.`);
    }
    const password = randomBytes(18).toString("base64url");
    must(
      docker(["run", "-d", "--name", CONTAINER, "--label", LABEL, "-e", `POSTGRES_PASSWORD=${password}`, "-p", `127.0.0.1:${PORT}:5432`, IMAGE]),
      "crear el contenedor",
    );
  }
  waitReady();
}

function down() {
  const st = containerState();
  if (!st) return;
  if (!st.ours) throw new Error(`El contenedor ${CONTAINER} no tiene la etiqueta ${LABEL}: no se elimina.`);
  must(docker(["rm", "-f", CONTAINER]), "eliminar el contenedor");
}

/** Ejecuta SQL como postgres (el mismo rol que usa Supabase para las migraciones). */
export function psql(sql, { tuplesOnly = false } = {}) {
  const args = ["exec", "-i", CONTAINER, "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-q"];
  if (tuplesOnly) args.push("-At");
  return docker(args, { input: sql });
}

function files(dir) {
  return readdirSync(join(ROOT, dir))
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => ({ name: f, sql: readFileSync(join(ROOT, dir, f), "utf8") }));
}

function migrate() {
  for (const m of files("supabase/migrations")) {
    const r = psql(m.sql);
    if (r.status !== 0) {
      process.stderr.write(r.stderr);
      throw new Error(`La migración ${m.name} falló`);
    }
    console.log(`  ✓ ${m.name}`);
  }
}

function seed() {
  const r = psql(readFileSync(join(ROOT, "supabase", "seed.sql"), "utf8"));
  if (r.status !== 0) {
    process.stderr.write(r.stderr);
    throw new Error("Los datos de prueba fallaron");
  }
  console.log("  ✓ seed.sql (datos ficticios)");
}

function reset() {
  down();
  up();
  console.log("Migraciones sobre una base vacía:");
  migrate();
  seed();
}

/** Corre cada archivo de supabase/tests dentro de una transacción que se deshace. */
function test() {
  reset();
  must(psql("create extension if not exists pgtap with schema extensions;"), "instalar pgTAP");
  const helpers = readFileSync(join(ROOT, "supabase", "tests", "_helpers.sql"), "utf8");
  let failed = 0;
  let passed = 0;
  for (const t of files("supabase/tests").filter((f) => !f.name.startsWith("_"))) {
    const sql = `begin;\nset local search_path = public, extensions;\n${helpers}\n${t.sql}\nrollback;\n`;
    const r = psql(sql, { tuplesOnly: true });
    const lines = r.stdout.split(/\r?\n/).filter(Boolean);
    const bad = lines.filter((l) => /^not ok/.test(l) || /^# Looks like/.test(l));
    const ok = lines.filter((l) => /^ok /.test(l)).length;
    passed += ok;
    if (r.status !== 0 || bad.length) {
      failed += Math.max(bad.length, 1);
      console.log(`✗ ${t.name}`);
      for (const l of lines.filter((l) => /^not ok|^#/.test(l))) console.log(`    ${l}`);
      if (r.stderr) console.log(r.stderr.trim().replace(/^/gm, "    "));
    } else {
      console.log(`✓ ${t.name} (${ok})`);
    }
  }
  console.log(`\nPruebas SQL: ${passed} ok, ${failed} con fallas`);
  if (failed) process.exitCode = 1;
}

const cmd = process.argv[2];
try {
  if (cmd === "up") up();
  else if (cmd === "down") down();
  else if (cmd === "reset") reset();
  else if (cmd === "test") test();
  else if (cmd === "migrate") migrate();
  else if (cmd === "psql") spawnSync("docker", ["exec", "-it", CONTAINER, "psql", "-U", "postgres"], { stdio: "inherit" });
  else {
    console.log("Uso: node scripts/db/local.mjs <up|reset|test|psql|down>");
    process.exitCode = 1;
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
