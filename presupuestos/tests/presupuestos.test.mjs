import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { CATEGORIAS, FUNCIONALIDADES, RUBROS, desdeCotizador, funcionalidad, rubroDesdeCotizador, sugeridas } from "../lib/biblioteca.mjs";
import { camposCanva, filasAlcance, consignaCanva, consignaContenido, datosAutofill, importe, leerRespuestaClaude, normalizar, paginas, totales, validar } from "../lib/presupuesto.mjs";
import { documentoCompleto, renderDocumento } from "../lib/render.mjs";
import { LARGO, PRESUPUESTOS, SOLICITUDES } from "../ejemplos/datos.mjs";

test("biblioteca: ids únicos, categorías válidas y textos completos", () => {
  const ids = FUNCIONALIDADES.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const f of FUNCIONALIDADES) {
    assert.ok(CATEGORIAS[f.categoria], `categoría de ${f.id}`);
    assert.ok(f.titulo.length > 3 && f.titulo.length <= 48, `título de ${f.id}`);
    assert.ok(f.descripcion.length >= 30 && f.descripcion.length <= 180, `descripción de ${f.id}`);
  }
});

test("biblioteca: cubre los rubros pedidos y todas las referencias existen", () => {
  for (const r of ["pilates", "peluqueria", "estetica", "odontologia", "consultorio", "veterinaria", "idiomas", "comercio", "profesionales", "otro"]) {
    assert.ok(RUBROS.find((x) => x.id === r), `falta el rubro ${r}`);
  }
  for (const r of RUBROS) {
    for (const id of r.sugeridas) assert.ok(funcionalidad(id, r.id), `${r.id} sugiere ${id}, que no existe`);
    for (const id of Object.keys(r.textos)) assert.ok(funcionalidad(id, r.id), `${r.id} reescribe ${id}, que no existe`);
  }
});

test("biblioteca: los ids del cotizador existen en el catálogo público", async () => {
  const fuente = await readFile(new URL("../../src/lab/cotizador/logic.ts", import.meta.url), "utf8");
  const idsCotizador = new Set([...fuente.matchAll(/\{ id: "([^"]+)", label:/g)].map((m) => m[1]));
  for (const f of FUNCIONALIDADES.filter((x) => x.cotizador)) {
    assert.ok(idsCotizador.has(f.cotizador), `${f.id} apunta a «${f.cotizador}», que no está en el cotizador`);
  }
  for (const r of RUBROS) assert.ok(idsCotizador.has(r.cotizador), `rubro ${r.id} → ${r.cotizador}`);
});

test("biblioteca: el rubro cambia el vocabulario sin cambiar el id", () => {
  assert.equal(funcionalidad("ges-clientes", "odontologia").titulo, "Registro de pacientes");
  assert.equal(funcionalidad("ges-clientes", "comercio").titulo, "Registro de clientes");
  assert.equal(funcionalidad("ges-clientes", "odontologia").id, "ges-clientes");
  assert.equal(sugeridas("pilates")[0].id, "web-presentacion");
});

test("solicitud → presupuesto: rubro y funcionalidades desde el cotizador", () => {
  const s = SOLICITUDES[0];
  assert.equal(rubroDesdeCotizador(s.rubros), "pilates");
  const fs = desdeCotizador(s.features, "pilates").map((f) => f.id);
  assert.ok(fs.includes("por-reservas") && fs.includes("ges-cuotas"));
  assert.equal(rubroDesdeCotizador(["inexistente"]), "otro");
});

test("ejemplos: los tres presupuestos son válidos y vinculados a su solicitud", () => {
  for (const p of PRESUPUESTOS) {
    assert.deepEqual(validar(normalizar(p)), [], p.numero);
    assert.ok(SOLICITUDES.find((s) => s.id === p.solicitudId));
  }
});

test("validar: detecta los errores habituales en español", () => {
  const e = validar({ numero: "2026-1", version: 0, moneda: "EUR", planes: [] });
  assert.ok(e.some((x) => x.includes("MC-AAAA-NNNN")));
  assert.ok(e.some((x) => x.includes("ARS o USD")));
  assert.ok(e.some((x) => x.includes("al menos un plan")));
  assert.ok(e.some((x) => x.includes("solicitud o un cliente")));
  const dos = structuredClone(PRESUPUESTOS[0]);
  dos.planes.forEach((p) => (p.destacado = true));
  assert.ok(validar(dos).some((x) => x.includes("Solo un plan")));
});

test("totales e importes: sin mezclar monedas", () => {
  const t = totales(normalizar(PRESUPUESTOS[0]));
  assert.equal(t[1].pagoUnico, 1680000);
  assert.equal(t[1].primerAnio, 1680000 + 12 * 75000);
  assert.equal(importe(1150000, "ARS"), "$ 1.150.000");
  assert.match(importe(2100, "USD"), /USD\s2\.100/);
  assert.throws(() => importe(1, "EUR"));
});

test("páginas: la extensión se adapta al contenido, sin máximo", () => {
  // Medido en Chrome: Barbería Norte ocupa 272 mm, más que una hoja (≈256 mm útiles).
  assert.deepEqual(paginas(normalizar(PRESUPUESTOS[1])), [["propuesta", "alcance", "planes"], ["condiciones"]]);
  const corto = { ...PRESUPUESTOS[1], planes: [{ ...PRESUPUESTOS[1].planes[0], funcionalidades: ["web-presentacion"] }] };
  assert.equal(paginas(normalizar(corto)).length, 1);
  assert.equal(paginas(normalizar(PRESUPUESTOS[2]))[0][0], "propuesta");
  const largo = normalizar(LARGO);
  const pgs = paginas(largo);
  assert.ok(pgs.length > 3, `esperaba más de 3 páginas, hubo ${pgs.length}`);
  const tramos = pgs.flat().filter((m) => m.startsWith("alcance"));
  assert.ok(tramos.length > 1, "la comparación se parte entre páginas");
  // Los tramos cubren todas las filas, en orden y sin repetir.
  const filas = tramos.flatMap((t) => { const [a, b] = t.split(":")[1].split("-").map(Number); return Array.from({ length: b - a }, (_, i) => a + i); });
  assert.deepEqual(filas, Array.from({ length: filas.length }, (_, i) => i));
  assert.deepEqual(paginas({ ...corto, paginas: [["propuesta"], ["planes"], ["alcance"], ["condiciones"]] }).length, 4);
});

test("Canva: campos y datos de Autofill coherentes con la plantilla", () => {
  const p = PRESUPUESTOS[2];
  const c = camposCanva(p);
  for (const k of ["numero", "cliente", "titulo", "resumen", "plan1_nombre", "plan3_pago_unico", "plan2_abono", "incluye", "valido_hasta"]) assert.ok(k in c, k);
  assert.equal(c.valido_hasta, "04/01/2027");
  assert.match(c.plan2_abono, /USD\s55 \/ mes/);
  const d = datosAutofill(p, { logoAssetId: "ASSET123" });
  assert.deepEqual(d.logo_cliente, { type: "image", asset_id: "ASSET123" });
  assert.equal(d.titulo.type, "text");
  assert.ok(Object.values(d).every((v) => v.type !== "text" || v.text.length > 0), "Autofill no acepta textos vacíos");
  const dos = datosAutofill(PRESUPUESTOS[0]);
  assert.equal(dos.plan3_nombre.text, " ", "los planes sin usar no dejan marcadores a la vista");
  assert.equal(dos.encabezado.text, "Presupuesto MC-2026-0101      Emitido el 15/12/2026      Válido hasta el 14/01/2027");
  assert.equal(dos.para.text, "Estudio Raíz Pilates · Lucía Ferreyra");
  assert.ok(!dos.incluye.text.includes("•"), "la viñeta la pone la plantilla");
});

test("consignas: contenido sin precios inventados y Canva con ambos caminos", () => {
  const s = SOLICITUDES[1];
  const c = consignaContenido({ solicitud: s, instrucciones: s.instrucciones, biblioteca: sugeridas("peluqueria") });
  assert.match(c, /No inventes precios/);
  assert.match(c, /por-reservas →/);
  assert.match(consignaCanva(PRESUPUESTOS[1], { plantillaId: "DAFxyz" }), /autofill-design con brand_template_id DAFxyz/);
  assert.match(consignaCanva(PRESUPUESTOS[1], {}), /copy-design/);
  assert.match(consignaCanva(PRESUPUESTOS[1], {}), /No exportes hasta que lo apruebe/);
  const pilates = consignaCanva(PRESUPUESTOS[0], { disenoMaestroId: "DAHxyz", plantillaId: "DAFxyz" });
  assert.match(pilates, /autofill-design con design_id DAHxyz/, "el diseño maestro tiene prioridad");
  assert.match(pilates, /Borrá la tarjeta 3/);
  assert.match(pilates, /plan destacado \(Completo\)/);
});

test("leerRespuestaClaude: acepta JSON con o sin bloque de código", () => {
  assert.equal(leerRespuestaClaude('Acá va:\n```json\n{"titulo":"Hola"}\n```').titulo, "Hola");
  assert.equal(leerRespuestaClaude('{"titulo":"Sin bloque"}').titulo, "Sin bloque");
  assert.throws(() => leerRespuestaClaude("nada"));
});

test("render: escapa HTML, numera páginas y produce marcadores para la plantilla maestra", () => {
  const p = structuredClone(PRESUPUESTOS[0]);
  p.titulo = "<script>alert(1)</script>";
  const html = renderDocumento(p);
  assert.ok(!html.includes("<script>"));
  assert.match(html, /Página 2 de 2/);
  const maestro = renderDocumento(PRESUPUESTOS[1], { marcadores: true });
  assert.match(maestro, /\{\{titulo\}\}/);
  assert.match(maestro, /\{\{logo_texto\}\}/);
  assert.match(maestro, /\{\{encabezado\}\}/);
  assert.match(maestro, /\{\{para\}\}/);
  assert.match(documentoCompleto(PRESUPUESTOS[0]), /^<!DOCTYPE html>/);
});
