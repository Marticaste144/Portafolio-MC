/**
 * Servidor estático mínimo para la demo de presupuestos (sin dependencias).
 * Solo escucha en 127.0.0.1. Uso: node presupuestos/demo/server.mjs [puerto]
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const puerto = Number(process.argv[2] ?? process.env.PORT ?? 5190);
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
};

/** Rutas públicas permitidas: la carpeta presupuestos y las fuentes del sitio. */
function resolver(url) {
  const ruta = decodeURIComponent(new URL(url, "http://x").pathname);
  if (ruta === "/" || ruta === "/index.html") return join(raiz, "presupuestos/demo/index.html");
  if (ruta.startsWith("/fonts/")) return join(raiz, "public", ruta);
  if (ruta.startsWith("/presupuestos/")) return join(raiz, ruta);
  return null;
}

createServer(async (req, res) => {
  try {
    const archivo = resolver(req.url ?? "/");
    const seguro = archivo && normalize(archivo).startsWith(raiz + sep);
    if (!seguro || !(await stat(archivo)).isFile()) throw new Error("404");
    res.writeHead(200, {
      "content-type": tipos[extname(archivo)] ?? "application/octet-stream",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    });
    res.end(await readFile(archivo));
  } catch {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("No encontrado");
  }
}).listen(puerto, "127.0.0.1", () => console.log(`Demo de presupuestos: http://127.0.0.1:${puerto}/`));
