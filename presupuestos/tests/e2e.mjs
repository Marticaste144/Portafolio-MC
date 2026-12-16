/**
 * Prueba de punta a punta de la demo + generación de PDF (Playwright).
 *
 * Levanta su propio servidor de la demo (puerto 5191) con una carpeta de datos
 * temporal, para no mezclar sus versiones con las reales.
 * Uso: node presupuestos/tests/e2e.mjs [salida]
 *   - Recorre el flujo con las tres solicitudes ficticias.
 *   - Simula el PDF «exportado de Canva» con el PDF de la vista previa (no es de Canva:
 *     el tramo Canva se valida a mano con el conector, ver README).
 *   - Guarda versiones, las ve, descarga y congela.
 *   - Capturas de escritorio y celular, PDFs de ejemplo y de la plantilla maestra.
 * Si este worktree no tiene node_modules, define MC_NODE_MODULES con la ruta a otro.
 */
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { documentoCompleto } from "../lib/render.mjs";
import { LARGO, PRESUPUESTOS } from "../ejemplos/datos.mjs";

const raiz = fileURLToPath(new URL("../..", import.meta.url));
const base = process.env.MC_NODE_MODULES ?? join(raiz, "node_modules");
const { chromium } = createRequire(join(base, "noop.js"))("@playwright/test");
import { spawn, execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
const PUERTO = 5191;
const URL_DEMO = `http://127.0.0.1:${PUERTO}/`;
const datosTmp = await mkdtemp(join(tmpdir(), "mc-presupuestos-e2e-"));
const servidor = spawn(process.execPath, [join(raiz, "presupuestos/demo/server.mjs"), String(PUERTO)], { env: { ...process.env, MC_PRESUPUESTOS_DATOS: datosTmp }, stdio: "pipe" });
await new Promise((ok, mal) => { servidor.stdout.once("data", ok); servidor.once("exit", () => mal(new Error("El servidor de la demo no arrancó"))); });
process.on("exit", () => servidor.kill());
const salida = resolve(process.argv[2] ?? join(raiz, "presupuestos/salida"));
await mkdir(join(salida, "capturas"), { recursive: true });

// Igual que playwright.config.ts: Chrome instalado (sin descargar navegadores).
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
const errores = [];
const ok = (m) => console.log(`✔ ${m}`);

/* ---------- 1. PDFs de ejemplo y plantillas maestras (render directo) ---------- */
const fuentes = new URL("/fonts", URL_DEMO).href;
async function pdf(html, archivo) {
  const pg = await browser.newPage();
  // Mismo origen que el servidor para que las fuentes carguen sin CORS.
  await pg.goto(URL_DEMO);
  await pg.setContent(html, { waitUntil: "networkidle" });
  await pg.evaluate(() => Promise.all([document.fonts.load("600 12pt Sora"), document.fonts.load("400 12pt Geist")]));
  const desbordes = await pg.$$eval(".hoja", (hs) =>
    hs.filter((h) => {
      const pie = h.querySelector(".pie");
      return pie.offsetTop + pie.offsetHeight > h.clientHeight - parseFloat(getComputedStyle(h).paddingBottom) + 1;
    }).length,
  );
  const fuentesOk = await pg.evaluate(() => document.fonts.check("600 12pt Sora") && document.fonts.check("400 12pt Geist"));
  await pg.pdf({ path: archivo, format: "A4", printBackground: true, preferCSSPageSize: true });
  await pg.screenshot({ path: archivo.replace(/\.pdf$/, ".png"), fullPage: true });
  await pg.close();
  return { desbordes, fuentesOk };
}

// Logo ficticio de Estudio Raíz Pilates (para probar la subida privada a Canva). Marca del cliente: sin violeta.
await mkdir(join(salida, "canva"), { recursive: true });
{
  const pg = await browser.newPage({ viewport: { width: 640, height: 240 }, deviceScaleFactor: 2 });
  await pg.goto(URL_DEMO);
  await pg.setContent(`<html><body style="margin:0;background:transparent"><div id="l" style="display:inline-flex;align-items:center;gap:22px;padding:24px 30px;font-family:Georgia,serif">
    <svg width="74" height="74" viewBox="0 0 74 74"><circle cx="37" cy="37" r="35" fill="#2f5d50"/><path d="M37 58V30M37 40c-9 0-15-7-15-15 9 0 15 7 15 15zm0-6c7 0 12-6 12-13-7 0-12 6-12 13z" stroke="#f3eadb" stroke-width="3.4" fill="none" stroke-linecap="round"/></svg>
    <div style="line-height:1"><div style="font-weight:700;font-size:40px;letter-spacing:-.03em;color:#2f5d50">Raíz</div><div style="font-weight:500;font-size:15px;letter-spacing:.32em;color:#8a6f4e;margin-top:6px">PILATES STUDIO</div></div></div></body></html>`);
  await pg.locator("#l").screenshot({ path: join(salida, "canva", "logo-estudio-raiz-ficticio.png"), omitBackground: true });
  await pg.close();
  ok("Logo ficticio para la prueba de subida privada");
}

await mkdir(join(salida, "ejemplos"), { recursive: true });
for (const p of [...PRESUPUESTOS, LARGO]) {
  const r = await pdf(documentoCompleto(p, { demo: true }, { fuentes }), join(salida, "ejemplos", `${p.numero}.pdf`));
  assert.equal(r.desbordes, 0, `${p.numero}: hay contenido que no entra en la hoja`);
  assert.ok(r.fuentesOk, "Sora y Geist cargadas");
  ok(`PDF de ejemplo ${p.numero} sin desbordes`);
}

// Plantillas maestras con marcadores {{campo}} para importar a Canva.
const maestro1 = { ...PRESUPUESTOS[1], validoHasta: "2027-01-01", cliente: { ...PRESUPUESTOS[1].cliente, contacto: "x" }, paginas: [["propuesta", "alcance", "planes", "condiciones"]] };
const maestro3 = { ...PRESUPUESTOS[2], paginas: [["propuesta", "planes", "condiciones"]] };
await mkdir(join(salida, "plantilla"), { recursive: true });
for (const [nombre, p] of [["maestro-1-plan", maestro1], ["maestro-2-3-planes", maestro3]]) {
  await pdf(documentoCompleto(p, { marcadores: true }, { fuentes }), join(salida, "plantilla", `${nombre}.pdf`));
  ok(`Plantilla maestra ${nombre}.pdf`);
}

/* ---------- 2. Flujo en la demo ---------- */
async function flujo(viewport, sufijo) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true, deviceScaleFactor: viewport.width < 600 ? 2 : 1 });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(URL_DEMO).origin });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errores.push(`${sufijo}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errores.push(`${sufijo}: ${m.text()}`));
  await page.goto(URL_DEMO);
  await page.evaluate(() => document.fonts.ready);

  for (const [i, p] of PRESUPUESTOS.entries()) {
    await page.locator(`[data-solicitud="${p.solicitudId}"]`).click();
    await page.locator('[data-paso="1"]').first().click();

    // Consigna de contenido → portapapeles.
    await page.locator('[data-accion="copiar-consigna"]').click();
    const consigna = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(consigna, /No inventes precios/);

    // Respuesta de Claude simulada con el ejemplo preparado (JSON con bloque de código).
    const { titulo, resumen, planes, condiciones } = p;
    await page.locator("[data-respuesta]").fill("```json\n" + JSON.stringify({ titulo, resumen, planes, condiciones }) + "\n```");
    await page.locator('[data-accion="aplicar-respuesta"]').click();
    await page.locator("[data-f='moneda']").selectOption(p.moneda);
    for (const [j, pl] of p.planes.entries()) {
      await page.locator(`[data-plan="${j}"][data-k="pagoUnico"]`).fill(String(pl.pagoUnico));
    }
    await page.locator("#errores .ok").waitFor();
    if (i === 0) await page.screenshot({ path: join(salida, "capturas", `1-contenido-${sufijo}.png`), fullPage: sufijo === "escritorio" });

    // Paso Canva: consigna y datos.
    await page.locator('nav [data-paso="2"]').click();
    // Por defecto: Autofill sobre el diseño maestro (camino probado en Canva).
    assert.match(await page.locator(".codigo").first().innerText(), /autofill-design con design_id DAHd25TFawY/);
    // Sin diseño maestro y con plantilla de marca: camino alternativo.
    await page.locator("[data-canva='disenoMaestroId']").fill("");
    await page.locator("[data-canva='plantillaId']").fill("DAF-EJEMPLO");
    await page.locator('nav [data-paso="1"]').click();
    await page.locator('nav [data-paso="2"]').click();
    assert.match(await page.locator(".codigo").first().innerText(), /autofill-design con brand_template_id DAF-EJEMPLO/);
    // Se restaura: el estado de Canva queda guardado para la próxima solicitud.
    await page.locator("[data-canva='plantillaId']").fill("");
    await page.locator("[data-canva='disenoMaestroId']").fill("DAHd25TFawY");
    await page.locator('nav [data-paso="1"]').click();
    await page.locator('nav [data-paso="2"]').click();
    assert.match(await page.locator(".codigo").first().innerText(), /design_id DAHd25TFawY/);
    await page.locator("[data-editurl]").fill("https://www.canva.com/design/DAG000EJEMPLO/edit");
    if (i === 0) await page.screenshot({ path: join(salida, "capturas", `2-canva-${sufijo}.png`) });
    // Camino con Claude Code: la demo deja el paquete; el script registra la versión sin el navegador.
    await page.locator('[data-accion="preparar-claude"]').click();
    await page.locator("#paquete-estado code").first().waitFor();
    const paquete = await (await fetch(`${URL_DEMO}api/paquetes/${p.numero}`)).json();
    assert.equal(paquete.presupuesto.numero, p.numero);
    assert.ok(paquete.campos.titulo && paquete.consigna.includes(p.numero));

    // Paso versiones: subir PDF (el de ejemplo generado arriba), ver, descargar, congelar.
    await page.locator('nav [data-paso="3"]').click();
    await page.locator("[data-pdf]").setInputFiles(join(salida, "ejemplos", `${p.numero}.pdf`));
    await page.locator("[data-nota]").fill("Primera versión");
    await page.locator('[data-accion="guardar-version"]').click();
    await page.locator(".tabla tbody tr").first().waitFor();
    await page.locator("[data-pdf]").setInputFiles(join(salida, "ejemplos", `${p.numero}.pdf`));
    await page.locator("[data-nota]").fill("Ajuste de textos");
    await page.locator('[data-accion="guardar-version"]').click();
    await page.waitForFunction(() => document.querySelectorAll(".tabla tbody tr").length === 2);
    // Una tercera versión registrada «por Claude Code» aparece sola (sondeo cada 4 s).
    execFileSync(process.execPath, [join(raiz, "presupuestos/scripts/registrar-version.mjs"), p.numero, join(salida, "ejemplos", `${p.numero}.pdf`), "--edit-url", "https://www.canva.com/design/DAG000EJEMPLO/edit", "--nota", "Registrada por script"], { env: { ...process.env, DEMO_URL: URL_DEMO.slice(0, -1) } });
    await page.waitForFunction(() => document.querySelectorAll(".tabla tbody tr").length === 3, null, { timeout: 10000 });
    assert.match(await page.locator(".tabla tbody tr").first().innerText(), /Registrada por Claude Code/);
    assert.match(await page.locator(".tabla tbody tr").first().innerText(), /v3/);

    const [descarga] = await Promise.all([page.waitForEvent("download"), page.locator(".tabla tbody tr").first().getByText("Descargar").click()]);
    assert.equal(descarga.suggestedFilename(), `${p.numero}-v3.pdf`);
    await page.locator(".tabla tbody tr").last().locator('[data-accion="enviar"]').click();
    await page.getByText("Enviada · congelada").waitFor();
    await page.locator(".tabla tbody tr").first().locator('[data-accion="ver"]').click();
    await page.locator("#visor[open]").waitFor();
    if (i === 0) await page.screenshot({ path: join(salida, "capturas", `3-visor-${sufijo}.png`) });
    await page.locator('[data-accion="cerrar-visor"]').click();
    if (i === 0) await page.screenshot({ path: join(salida, "capturas", `3-versiones-${sufijo}.png`), fullPage: sufijo === "escritorio" });
    ok(`${sufijo}: ${p.cliente.negocio} → contenido, paquete para Claude Code, 2 versiones + 1 por script, ver, descargar y congelar`);
  }

  // Desbordes en la vista previa de la demo.
  const desbordes = await page.$$eval('.hoja[data-desborda="true"]', (h) => h.length);
  assert.equal(desbordes, 0);
  // Sin scroll horizontal.
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(ancho <= 0, `${sufijo}: scroll horizontal de ${ancho}px`);
  await ctx.close();
}

await flujo({ width: 1440, height: 900 }, "escritorio");
// Historial limpio para la segunda pasada (el servidor lee del disco en cada pedido).
await rm(join(datosTmp, "versiones"), { recursive: true, force: true });
await flujo({ width: 390, height: 844 }, "celular");
await browser.close();

if (errores.length) {
  console.error("Errores de consola:\n" + errores.join("\n"));
  process.exit(1);
}
servidor.kill();
await rm(datosTmp, { recursive: true, force: true });
await writeFile(join(salida, "e2e-ok.txt"), new Date().toISOString());
ok("Sin errores de consola");
