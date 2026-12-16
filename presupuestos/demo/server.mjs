/**
 * Servidor de la demo de presupuestos (sin dependencias). Solo escucha en 127.0.0.1.
 * Uso: node presupuestos/demo/server.mjs [puerto]
 *
 * Además de servir la demo, expone un puente local para reducir pasos manuales:
 *   GET  /api/estado
 *   PUT  /api/paquetes/:numero         la demo deja el presupuesto listo para Claude Code
 *   GET  /api/paquetes/:numero         Claude Code lo lee
 *   GET  /api/versiones?numero=…       historial
 *   POST /api/versiones                registra una versión (PDF de Canva + enlace editable)
 *   GET  /api/versiones/:id.pdf        el PDF
 *   POST /api/versiones/:id/enviar     la congela
 * Los archivos quedan en presupuestos/salida/{paquetes,versiones}/ (no se versionan).
 * Es un sustituto local de lo que en la integración definitiva harán
 * Supabase Storage y las tablas quote_versions (ver README §9).
 */
import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const puerto = Number(process.argv[2] ?? process.env.PORT ?? 5190);
const ORIGEN = `http://127.0.0.1:${puerto}`;
// MC_PRESUPUESTOS_DATOS permite otra carpeta (las pruebas usan una temporal).
const DATOS = resolve(process.env.MC_PRESUPUESTOS_DATOS ?? join(raiz, "presupuestos/salida"));
const DIR_PAQ = join(DATOS, "paquetes");
const DIR_VER = join(DATOS, "versiones");
const MAX_PDF = 20 * 1024 * 1024;
const NUMERO = /^MC-\d{4}-\d{4}$/;
const ID_VERSION = /^(MC-\d{4}-\d{4})-v(\d{1,3})$/;
const EDIT_URL = /^https:\/\/(www\.)?canva\.com\/design\/[\w-]+(\/[\w-]+)?\/(edit|view)([?#].*)?$/;

const tipos = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};

/** Rutas estáticas permitidas: la carpeta presupuestos y las fuentes del sitio. */
function resolver(ruta) {
  if (ruta === "/" || ruta === "/index.html") return join(raiz, "presupuestos/demo/index.html");
  if (ruta.startsWith("/fonts/")) return join(raiz, "public", ruta);
  if (ruta.startsWith("/presupuestos/") && !ruta.startsWith("/presupuestos/salida/versiones/") && !ruta.startsWith("/presupuestos/salida/paquetes/")) return join(raiz, ruta);
  return null;
}

const json = (res, code, cuerpo) => {
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(JSON.stringify(cuerpo));
};

async function leerCuerpo(req, limite) {
  const partes = [];
  let total = 0;
  for await (const c of req) {
    total += c.length;
    if (total > limite) throw Object.assign(new Error("El cuerpo es demasiado grande."), { code: 413 });
    partes.push(c);
  }
  return Buffer.concat(partes);
}

async function leerJSON(archivo, porDefecto) {
  try {
    return JSON.parse(await readFile(archivo, "utf8"));
  } catch {
    return porDefecto;
  }
}

const metaDe = (numero) => join(DIR_VER, numero, "versiones.json");

async function api(req, res, url) {
  // Las escrituras solo desde la propia demo o desde herramientas locales sin Origin (curl, scripts).
  if (req.method !== "GET") {
    const origen = req.headers.origin;
    if (origen && origen !== ORIGEN) return json(res, 403, { error: "Origen no permitido." });
    if (!(req.headers["content-type"] ?? "").startsWith("application/json")) return json(res, 415, { error: "Se espera JSON." });
  }
  const r = url.pathname;

  if (r === "/api/estado" && req.method === "GET") return json(res, 200, { ok: true, puente: "local" });

  let m = r.match(/^\/api\/paquetes\/(MC-\d{4}-\d{4})$/);
  if (m) {
    const archivo = join(DIR_PAQ, `${m[1]}.json`);
    if (req.method === "GET") {
      const p = await leerJSON(archivo, null);
      return p ? json(res, 200, p) : json(res, 404, { error: "No hay paquete para ese número." });
    }
    if (req.method === "PUT") {
      const p = JSON.parse((await leerCuerpo(req, 2 * 1024 * 1024)).toString("utf8"));
      if (p?.presupuesto?.numero !== m[1]) return json(res, 400, { error: "El número no coincide." });
      await mkdir(DIR_PAQ, { recursive: true });
      await writeFile(archivo, JSON.stringify({ ...p, preparado: new Date().toISOString() }, null, 2));
      return json(res, 200, { ok: true, archivo: `presupuestos/salida/paquetes/${m[1]}.json` });
    }
  }

  if (r === "/api/versiones" && req.method === "GET") {
    const numero = url.searchParams.get("numero") ?? "";
    if (!NUMERO.test(numero)) return json(res, 400, { error: "Número inválido." });
    const vs = await leerJSON(metaDe(numero), []);
    return json(res, 200, vs.sort((a, b) => b.version - a.version));
  }

  if (r === "/api/versiones" && req.method === "POST") {
    const b = JSON.parse((await leerCuerpo(req, Math.ceil(MAX_PDF * 1.4))).toString("utf8"));
    if (!NUMERO.test(b.numero ?? "")) return json(res, 400, { error: "Número inválido." });
    if (b.editUrl && !EDIT_URL.test(b.editUrl)) return json(res, 400, { error: "El enlace de edición tiene que ser de canva.com/design/…" });
    const pdf = Buffer.from(String(b.pdf ?? ""), "base64");
    if (pdf.length === 0 || pdf.length > MAX_PDF || pdf.subarray(0, 5).toString("latin1") !== "%PDF-") return json(res, 400, { error: "El archivo tiene que ser un PDF de hasta 20 MB." });
    await mkdir(join(DIR_VER, b.numero), { recursive: true });
    const vs = await leerJSON(metaDe(b.numero), []);
    const version = vs.reduce((mx, v) => Math.max(mx, v.version), 0) + 1;
    const id = `${b.numero}-v${version}`;
    await writeFile(join(DIR_VER, b.numero, `${id}.pdf`), pdf);
    const meta = {
      id,
      numero: b.numero,
      version,
      guardada: new Date().toISOString(),
      estado: "borrador",
      origen: b.origen === "canva" ? "canva" : "vista-previa",
      registradaPor: b.registradaPor === "claude-code" ? "claude-code" : "demo",
      nota: String(b.nota ?? "").slice(0, 200),
      editUrl: b.editUrl ?? "",
      designId: /^[\w-]{6,20}$/.test(b.designId ?? "") ? b.designId : "",
      archivo: String(b.archivo ?? `${id}.pdf`).slice(0, 120),
      bytes: pdf.length,
      contenido: b.contenido ?? null,
    };
    vs.push(meta);
    await writeFile(metaDe(b.numero), JSON.stringify(vs, null, 2));
    return json(res, 201, meta);
  }

  m = r.match(/^\/api\/versiones\/(MC-\d{4}-\d{4}-v\d{1,3})(\.pdf|\/enviar)$/);
  if (m) {
    const [, numero] = m[1].match(ID_VERSION);
    const vs = await leerJSON(metaDe(numero), []);
    const v = vs.find((x) => x.id === m[1]);
    if (!v) return json(res, 404, { error: "No existe esa versión." });
    if (m[2] === ".pdf" && req.method === "GET") {
      res.writeHead(200, { "content-type": "application/pdf", "content-disposition": `inline; filename="${v.id}.pdf"`, "cache-control": "no-store", "x-content-type-options": "nosniff" });
      return res.end(await readFile(join(DIR_VER, numero, `${v.id}.pdf`)));
    }
    if (m[2] === "/enviar" && req.method === "POST") {
      if (v.estado !== "enviada") Object.assign(v, { estado: "enviada", enviada: new Date().toISOString() });
      await writeFile(metaDe(numero), JSON.stringify(vs, null, 2));
      return json(res, 200, v);
    }
  }
  return json(res, 404, { error: "Ruta desconocida." });
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", ORIGEN);
    const ruta = decodeURIComponent(url.pathname);
    if (ruta.startsWith("/api/")) return await api(req, res, url);
    const archivo = resolver(ruta);
    const seguro = archivo && normalize(archivo).startsWith(raiz + sep);
    if (!seguro || !(await stat(archivo)).isFile()) throw Object.assign(new Error("404"), { code: 404 });
    res.writeHead(200, { "content-type": tipos[extname(archivo)] ?? "application/octet-stream", "cache-control": "no-store", "x-content-type-options": "nosniff" });
    res.end(await readFile(archivo));
  } catch (e) {
    if (res.headersSent) return res.end();
    if (e instanceof SyntaxError) return json(res, 400, { error: "JSON inválido." });
    if (e.code === 413) return json(res, 413, { error: e.message });
    if (e.code === 404 || e.code === "ENOENT") {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      return res.end("No encontrado");
    }
    console.error(e);
    return json(res, 500, { error: "Error interno." });
  }
}).listen(puerto, "127.0.0.1", () => console.log(`Demo de presupuestos: ${ORIGEN}/`));

