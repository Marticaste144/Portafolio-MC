/**
 * Registra en la demo una versión exportada de Canva (sin pasar por el navegador).
 *
 * Uso:
 *   node presupuestos/scripts/registrar-version.mjs MC-2026-0101 ruta/al.pdf \
 *     --edit-url https://www.canva.com/design/DAH…/edit --design-id DAH… --nota "Autofill + reacomodo"
 *
 * Toma el contenido del paquete que preparó la demo (/api/paquetes/:numero), así la
 * versión queda con su copia del contenido. Requiere la demo corriendo.
 */
import { readFile } from "node:fs/promises";

const BASE = process.env.DEMO_URL ?? "http://127.0.0.1:5190";
const [numero, ruta, ...resto] = process.argv.slice(2);
const opt = {};
for (let i = 0; i < resto.length; i += 2) opt[resto[i].replace(/^--/, "")] = resto[i + 1];

if (!/^MC-\d{4}-\d{4}$/.test(numero ?? "") || !ruta) {
  console.error("Uso: registrar-version.mjs MC-AAAA-NNNN archivo.pdf [--edit-url URL] [--design-id ID] [--nota TEXTO]");
  process.exit(2);
}

const pdf = await readFile(ruta);
if (pdf.subarray(0, 5).toString("latin1") !== "%PDF-") {
  console.error("El archivo no es un PDF.");
  process.exit(1);
}

const paq = await fetch(`${BASE}/api/paquetes/${numero}`).then((r) => (r.ok ? r.json() : null));
const r = await fetch(`${BASE}/api/versiones`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    numero,
    pdf: pdf.toString("base64"),
    archivo: ruta.split(/[\\/]/).pop(),
    editUrl: opt["edit-url"] ?? "",
    designId: opt["design-id"] ?? "",
    nota: opt.nota ?? "",
    origen: "canva",
    registradaPor: "claude-code",
    contenido: paq?.presupuesto ?? null,
  }),
});
const cuerpo = await r.json();
if (!r.ok) {
  console.error(`No se pudo registrar: ${cuerpo.error}`);
  process.exit(1);
}
console.log(`Registrada ${cuerpo.id} (${Math.round(cuerpo.bytes / 1024)} KB)${paq ? "" : " · sin paquete: la versión no guarda copia del contenido"}`);
