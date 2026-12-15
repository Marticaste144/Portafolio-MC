#!/usr/bin/env node
/**
 * Busca secretos donde no deben estar.
 *
 *   node scripts/security/scan.mjs bundle    archivos de dist/ (lo que llega al navegador)
 *   node scripts/security/scan.mjs history   cambios de esta rama respecto de producción + archivos versionados
 *
 * Señales: claves de servicio de Supabase (JWT con role service_role o
 * sb_secret_), claves privadas, cadenas de conexión con contraseña, tokens de
 * proveedores conocidos y cualquier JWT real. Sale con código 1 si encuentra algo.
 * Nunca imprime el secreto completo: solo dónde está y una vista recortada.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.MC_SCAN_BASE ?? "claude/personal-portfolio-site-in28rv";

const PATTERNS = [
  { name: "clave secreta de Supabase", re: /sb_secret_[A-Za-z0-9_-]{10,}/g },
  { name: "nombre de clave de servicio con valor", re: /SUPABASE_SERVICE_ROLE_KEY\s*[=:]\s*["']?[A-Za-z0-9._-]{20,}/g },
  { name: "clave privada", re: /-----BEGIN (?:RSA |EC |OPENSSH |)PRIVATE KEY-----/g },
  { name: "cadena de conexión con contraseña", re: /postgres(?:ql)?:\/\/[^:\s/'"]+:[^@\s'"$]{6,}@(?!db:|localhost|127\.0\.0\.1)/g },
  { name: "token de Mercado Pago", re: /APP_USR-\d{6,}-[A-Za-z0-9-]{10,}/g },
  { name: "clave de Resend", re: /re_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/g },
  { name: "token de GitHub", re: /gh[pousr]_[A-Za-z0-9]{30,}/g },
  { name: "JWT", re: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{16,}/g },
];

function jwtRole(token) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).role ?? null;
  } catch {
    return null;
  }
}

function scanText(label, text) {
  const found = [];
  for (const p of PATTERNS) {
    for (const m of text.matchAll(p.re)) {
      const role = p.name === "JWT" ? jwtRole(m[0]) : null;
      found.push({ where: label, what: role ? `JWT (role: ${role})` : p.name, preview: `${m[0].slice(0, 12)}…` });
    }
  }
  return found;
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const mode = process.argv[2];
let findings = [];
if (mode === "bundle") {
  const files = walk("dist").filter((f) => /\.(js|css|html|json|txt|map)$/.test(f));
  if (!files.length) throw new Error("No hay dist/: corré npm run build antes.");
  for (const f of files) findings.push(...scanText(f, readFileSync(f, "utf8")));
  // Ninguna variable que no sea VITE_* puede llegar al bundle
  for (const f of files) {
    const t = readFileSync(f, "utf8");
    for (const name of ["SUPABASE_SERVICE_ROLE_KEY", "INTAKE_ORIGIN_SALT", "TURNSTILE_SECRET_KEY", "SUPABASE_DB_PASSWORD"])
      if (t.includes(name)) findings.push({ where: f, what: `variable de servidor ${name}`, preview: name });
  }
  console.log(`Bundle: ${files.length} archivos revisados.`);
} else if (mode === "history") {
  const diff = execFileSync("git", ["log", "-p", "--no-color", `${BASE}..HEAD`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  findings.push(...scanText(`historial ${BASE}..HEAD`, diff));
  const staged = execFileSync("git", ["diff", "--cached", "--no-color"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  findings.push(...scanText("cambios preparados", staged));
  const unstaged = execFileSync("git", ["diff", "--no-color"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  findings.push(...scanText("cambios sin preparar", unstaged));
  const untracked = execFileSync("git", ["ls-files", "--others", "--exclude-standard"], { encoding: "utf8" }).split("\n").filter(Boolean);
  for (const f of untracked) {
    try {
      findings.push(...scanText(f, readFileSync(f, "utf8")));
    } catch {
      /* binario */
    }
  }
  const ignored = execFileSync("git", ["check-ignore", ".env", ".env.local", ".env.production", ".env.development.local"], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean);
  if (ignored.length < 4) findings.push({ where: ".gitignore", what: "no ignora todos los archivos .env", preview: ignored.join(", ") });
  console.log(`Historial: commits ${BASE}..HEAD, cambios pendientes y ${untracked.length} archivos nuevos revisados.`);
} else {
  console.log("Uso: node scripts/security/scan.mjs <bundle|history>");
  process.exit(1);
}

if (findings.length) {
  console.log(`✗ ${findings.length} hallazgo(s):`);
  for (const f of findings) console.log(`  - ${f.what} en ${f.where} (${f.preview})`);
  process.exitCode = 1;
} else {
  console.log("✓ Sin secretos.");
}
