import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";

const csp = () => {
  const v = JSON.parse(readFileSync("vercel.json", "utf8")) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
  return v.headers[0].headers.find((h) => h.key === "Content-Security-Policy")!.value;
};

test("la CSP autoriza el script en línea de index.html por su hash exacto (sin unsafe-inline)", () => {
  const html = readFileSync("index.html", "utf8");
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
  const policy = csp();
  for (const h of scripts) assert.ok(policy.includes(h), `falta ${h}: si cambia el script, actualizar vercel.json`);
  assert.doesNotMatch(policy, /unsafe-inline|unsafe-eval/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.match(policy, /object-src 'none'/);
});

test("la plantilla de entorno no tiene valores y las claves de servidor nunca son VITE_", () => {
  const lines = readFileSync(".env.example", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l));
  assert.ok(lines.length >= 4);
  for (const l of lines) assert.match(l, /^[A-Z_]+=$/, `con valor: ${l}`);
  for (const l of lines.filter((x) => /SERVICE_ROLE|SECRET|SALT|PASSWORD/.test(x))) assert.ok(!l.startsWith("VITE_"), l);
});

test("git ignora los .env reales y conserva la plantilla", () => {
  const out = execFileSync("git", ["check-ignore", ".env", ".env.local", ".env.production"], { encoding: "utf8" });
  assert.equal(out.trim().split(/\r?\n/).length, 3);
  assert.throws(() => execFileSync("git", ["check-ignore", ".env.example"], { stdio: "pipe" }));
});

test("el código del navegador solo lee variables VITE_ públicas", () => {
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  for (const f of walk("src").filter((x) => /\.(ts|tsx)$/.test(x))) {
    const t = readFileSync(f, "utf8");
    assert.doesNotMatch(t, /SERVICE_ROLE|service_role_key|sb_secret_/i, f);
    for (const m of t.matchAll(/import\.meta\.env\.([A-Z_]+)/g)) assert.ok(m[1].startsWith("VITE_") || ["DEV", "PROD", "MODE", "BASE_URL"].includes(m[1]), `${f}: ${m[1]}`);
  }
});

test("las migraciones son reproducibles: orden por fecha y sin datos personales reales", () => {
  const files = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql"));
  assert.deepEqual(files, [...files].sort());
  for (const f of files) assert.match(f, /^\d{14}_[a-z_]+\.sql$/);
  const seed = readFileSync("supabase/seed.sql", "utf8");
  for (const m of seed.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) assert.match(m[0], /@ejemplo\.test$/, `correo no ficticio: ${m[0]}`);
});
