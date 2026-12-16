/**
 * Modelo del presupuesto (prueba de concepto, sin base de datos).
 *
 * Pensado para mapear 1:1 con las tablas ya diseñadas en
 * docs/arquitectura/modelo-de-datos.md (migración 5):
 *   quotes          ← numero, titulo, moneda, solicitudId / clienteId
 *   quote_versions  ← version, condiciones, validoHasta, pdf (documento)
 *   quote_sections  ← planes
 *   quote_items     ← planes[].funcionalidades + importes
 * Lo propio de Canva (designId, editUrl) iría en quote_versions como
 * metadatos nuevos: queda como decisión pendiente (ver README).
 */
import { funcionalidad } from "./biblioteca.mjs";

export const MONEDAS = ["ARS", "USD"];
export const MAX_PLANES = 3;

const fmt = {
  ARS: new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }),
  USD: new Intl.NumberFormat("es-AR", { style: "currency", currency: "USD", currencyDisplay: "code", maximumFractionDigits: 0 }),
};

/** Importe con la moneda del presupuesto. Nunca se mezclan monedas. */
export function importe(n, moneda) {
  if (n == null || n === "") return "";
  const f = fmt[moneda];
  if (!f) throw new Error(`Moneda no admitida: ${moneda}`);
  // Intl usa espacio duro; lo normalizamos para que Canva y PDF lo traten igual.
  return f.format(Number(n)).replace(/ /g, " ");
}

export function fechaCorta(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function sumarDias(iso, dias) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Number(dias));
  return d.toISOString().slice(0, 10);
}

/** Completa textos de funcionalidades desde la biblioteca cuando vienen solo como id. */
export function normalizar(p) {
  const rubroId = p.cliente?.rubro ?? "otro";
  return {
    ...p,
    validoHasta: p.validoHasta ?? (p.fecha && p.condiciones?.validezDias ? sumarDias(p.fecha, p.condiciones.validezDias) : undefined),
    planes: (p.planes ?? []).map((plan) => ({
      ...plan,
      funcionalidades: (plan.funcionalidades ?? []).map((f) => {
        if (typeof f === "string") return funcionalidad(f, rubroId) ?? { id: f, titulo: f, descripcion: "" };
        if (f.id && (!f.titulo || f.descripcion == null)) return { ...(funcionalidad(f.id, rubroId) ?? {}), ...f };
        return f;
      }),
    })),
  };
}

/** Devuelve una lista de errores en español (vacía si el presupuesto es válido). */
export function validar(p) {
  const e = [];
  if (!p || typeof p !== "object") return ["El presupuesto está vacío."];
  if (!p.numero || !/^MC-\d{4}-\d{4}$/.test(p.numero)) e.push("El número debe tener el formato MC-AAAA-NNNN.");
  if (!Number.isInteger(p.version) || p.version < 1) e.push("La versión debe ser un número entero desde 1.");
  if (!MONEDAS.includes(p.moneda)) e.push("La moneda debe ser ARS o USD (una sola por presupuesto).");
  if (!p.fecha || !/^\d{4}-\d{2}-\d{2}$/.test(p.fecha)) e.push("Falta la fecha de emisión (AAAA-MM-DD).");
  if (!p.cliente?.negocio?.trim()) e.push("Falta el nombre del negocio.");
  if (!p.solicitudId && !p.clienteId) e.push("El presupuesto necesita una solicitud o un cliente asociado.");
  if (!p.titulo?.trim()) e.push("Falta el título.");
  if (p.titulo && p.titulo.length > 70) e.push("El título es largo: usá hasta 70 caracteres para que entre en una línea o dos.");
  if (p.resumen && p.resumen.length > 420) e.push("El resumen supera 420 caracteres: acortalo para mantener el presupuesto compacto.");
  const planes = p.planes ?? [];
  if (planes.length < 1) e.push("Incluí al menos un plan.");
  if (planes.length > MAX_PLANES) e.push(`Hasta ${MAX_PLANES} planes por presupuesto.`);
  planes.forEach((plan, i) => {
    const n = `Plan ${i + 1}`;
    if (!plan.nombre?.trim()) e.push(`${n}: falta el nombre.`);
    if (!plan.funcionalidades?.length) e.push(`${n}: elegí al menos una funcionalidad.`);
    if ((plan.funcionalidades?.length ?? 0) > 12) e.push(`${n}: más de 12 funcionalidades no entran con claridad; agrupalas.`);
    for (const k of ["pagoUnico", "abonoMensual"]) {
      if (plan[k] != null && (typeof plan[k] !== "number" || plan[k] < 0)) e.push(`${n}: el importe «${k}» debe ser un número positivo.`);
    }
    if (plan.pagoUnico == null && plan.abonoMensual == null) e.push(`${n}: indicá un pago único, un abono mensual o ambos.`);
    for (const f of plan.funcionalidades ?? []) {
      if (typeof f !== "string" && !f.titulo?.trim()) e.push(`${n}: hay una funcionalidad sin título.`);
    }
  });
  if (planes.filter((x) => x.destacado).length > 1) e.push("Solo un plan puede ir destacado.");
  return e;
}

/** Totales por plan, en la moneda del presupuesto. */
export function totales(p) {
  return (p.planes ?? []).map((plan) => {
    const extras = (plan.extras ?? []).reduce(
      (acc, x) => {
        if (x.periodicidad === "mensual") acc.mensual += x.monto;
        else acc.unico += x.monto;
        return acc;
      },
      { unico: 0, mensual: 0 },
    );
    return {
      plan: plan.nombre,
      pagoUnico: (plan.pagoUnico ?? 0) + extras.unico,
      abonoMensual: (plan.abonoMensual ?? 0) + extras.mensual,
      primerAnio: (plan.pagoUnico ?? 0) + extras.unico + 12 * ((plan.abonoMensual ?? 0) + extras.mensual),
    };
  });
}

/**
 * Estructura de páginas: sin portada y sin máximo. La extensión se adapta al
 * contenido (ver paginas()). Orden: con 1 plan, propuesta → qué incluye →
 * inversión → condiciones; con varios, propuesta → planes → condiciones →
 * comparación de qué incluye cada plan.
 * `p.paginas` permite forzar otra estructura (lo decide Martina).
 */
export const MODULOS = {
  propuesta: "Encabezado, destinatario, título y propuesta",
  alcance: "Qué incluye (funcionalidades del plan)",
  planes: "Planes e inversión",
  condiciones: "Condiciones comerciales y próximos pasos",
};

/* ---- Paginación según el contenido (sin máximo de páginas) ----
 * Se estima la altura de cada bloque en mm y se acomodan en hojas A4.
 * «Qué incluye» se puede partir por filas entre páginas («alcance:desde-hasta»).
 * Las constantes son conservadoras; la demo y el e2e además miden en el
 * navegador y avisan si algo no entra. */
const UTIL_MM = 297 - 16 - 13 - 12 - 6; // hoja − márgenes − pie − 6 mm de margen de seguridad (medido en Chrome)
const CAB_SECUNDARIA_MM = 13;
const SEC_MM = 6.5; // margen superior de cada sección
const lineas = (t, cpl) => Math.max(1, Math.ceil(String(t ?? "").length / cpl));
const sumaLineas = (xs, cpl) => (xs ?? []).reduce((s, x) => s + lineas(x, cpl), 0);

/** Filas de «Qué incluye»: pares de funcionalidades (1 plan) o filas de la matriz (varios planes). */
export function filasAlcance(pIn) {
  const p = normalizar(pIn);
  if (p.planes.length <= 1) {
    const fs = p.planes[0]?.funcionalidades ?? [];
    const filas = [];
    for (let i = 0; i < fs.length; i += 2) filas.push(fs.slice(i, i + 2));
    return filas;
  }
  const filas = [];
  const vistos = new Map();
  p.planes.forEach((plan, i) =>
    plan.funcionalidades.forEach((f) => {
      const k = f.id ?? f.titulo;
      if (!vistos.has(k)) {
        vistos.set(k, filas.length);
        filas.push({ f, en: new Set() });
      }
      filas[vistos.get(k)].en.add(i);
    }),
  );
  return filas;
}

function altoFila(fila, unPlan) {
  if (unPlan) return 3.4 + 4.8 + Math.max(...fila.map((f) => lineas(f.descripcion, 50))) * 4.3;
  return 8.6 + lineas(fila.f.descripcion, 84) * 4.2;
}

export function estimarAltos(pIn) {
  const p = normalizar(pIn);
  const unPlan = p.planes.length <= 1;
  const c = p.condiciones ?? {};
  const listaAlto = (xs) => (xs?.length ? 5.5 + sumaLineas(xs, 50) * 4.6 + 4 : 0);
  return {
    propuesta: 47 + lineas(p.titulo, 36) * 10.5 + (p.resumen ? 5 + lineas(p.resumen, 86) * 5.8 : 0),
    alcanceCab: unPlan ? SEC_MM : 22,
    filas: filasAlcance(p).map((f) => altoFila(f, unPlan)),
    planes: unPlan
      ? SEC_MM + 25 + (p.planes[0]?.abonoIncluye?.length ? 6 + p.planes[0].abonoIncluye.length * 4.6 : 0)
      : SEC_MM + 51 + Math.max(0, ...p.planes.map((x) => lineas(x.descripcion, 34) * 4.2)),
    condiciones:
      SEC_MM +
      5.5 + Math.max(lineas(c.formaDePago, 50), lineas(c.plazoEntrega, 50)) * 4.6 + 4 +
      Math.max(listaAlto(c.incluye), listaAlto(c.noIncluye)) +
      listaAlto(c.notas) +
      20.5,
  };
}

export function paginas(p) {
  if (Array.isArray(p.paginas) && p.paginas.length) return p.paginas;
  const unPlan = (p.planes ?? []).length <= 1;
  const a = estimarAltos(p);
  const orden = unPlan ? ["propuesta", "alcance", "planes", "condiciones"] : ["propuesta", "planes", "condiciones", "alcance"];
  const hojas = [[]];
  let libre = UTIL_MM;
  const nueva = () => {
    hojas.push([]);
    libre = UTIL_MM - CAB_SECUNDARIA_MM;
  };
  for (const m of orden) {
    if (m !== "alcance") {
      const h = a[m];
      if (h > libre && hojas.at(-1).length) nueva();
      hojas.at(-1).push(m);
      libre -= h;
      continue;
    }
    // «Qué incluye»: se reparte por filas; al menos 2 filas por tramo para no dejar huérfanas.
    let i = 0;
    const n = a.filas.length;
    while (i < n) {
      let alto = a.alcanceCab;
      let j = i;
      while (j < n && alto + a.filas[j] <= libre) alto += a.filas[j++];
      if (j - i < Math.min(2, n - i) && hojas.at(-1).length) {
        nueva();
        continue;
      }
      if (j === i) j = i + 1; // una fila que no entra ni en hoja vacía: se pone igual y el control visual lo marca
      hojas.at(-1).push(i === 0 && j === n ? "alcance" : `alcance:${i}-${j}`);
      libre -= alto;
      i = j;
      if (i < n) nueva();
    }
  }
  return hojas.filter((h) => h.length);
}

/* ------------------------------------------------------------------ */
/* Consignas para Claude                                               */
/* ------------------------------------------------------------------ */

/** Esquema que Claude debe devolver en el paso de contenido. */
export const ESQUEMA_CONTENIDO = `{
  "titulo": "string, máx. 70 caracteres, concreto (qué se va a construir)",
  "resumen": "string, 2 o 3 oraciones, máx. 420 caracteres, en segunda persona (vos)",
  "planes": [
    {
      "nombre": "string corto (ej.: Esencial, Completo)",
      "descripcion": "string, una oración",
      "destacado": "boolean, como mucho uno",
      "funcionalidades": ["id de la biblioteca", "o { id, titulo, descripcion } si se personaliza"],
      "pagoUnico": "number o null (lo completa Martina si no lo indicó)",
      "abonoMensual": "number o null",
      "abonoIncluye": ["string"]
    }
  ],
  "condiciones": {
    "formaDePago": "string",
    "plazoEntrega": "string",
    "incluye": ["string"],
    "noIncluye": ["string"],
    "notas": ["string"]
  }
}`;

/**
 * Paso 1 — contenido. Martina lo pega en Claude (claude.ai o Claude Code) junto
 * con sus instrucciones. Claude redacta; los precios los pone Martina.
 */
export function consignaContenido({ solicitud, instrucciones, biblioteca }) {
  return [
    "Sos asistente comercial de MC. (Martina Castellani, diseño y desarrollo web a medida).",
    "Redactá el contenido de un presupuesto compacto (1 a 3 páginas, sin portada ni relleno) en español de Argentina, claro para alguien sin conocimientos técnicos. Tuteo con «vos».",
    "",
    "Reglas:",
    "- Usá las funcionalidades de la biblioteca por su id. Si personalizás una, devolvé { id, titulo, descripcion } manteniendo el id.",
    "- No inventes precios, plazos, testimonios ni resultados. Si un importe no está en las instrucciones, devolvé null.",
    "- Sin superlativos vacíos («increíble», «de vanguardia»). Cada frase tiene que servirle al cliente para decidir.",
    "- Entre 1 y 3 planes; hasta 12 funcionalidades por plan.",
    "- Respondé SOLO con JSON válido con este esquema:",
    ESQUEMA_CONTENIDO,
    "",
    "Solicitud:",
    JSON.stringify(solicitud, null, 2),
    "",
    "Funcionalidades disponibles para este rubro (id → título):",
    biblioteca.map((f) => `- ${f.id} → ${f.titulo}`).join("\n"),
    "",
    "Instrucciones de Martina:",
    instrucciones?.trim() || "(sin instrucciones adicionales)",
  ].join("\n");
}

/** Interpreta la respuesta de Claude (acepta el JSON con o sin bloque ```json). */
export function leerRespuestaClaude(texto) {
  const m = texto.match(/```(?:json)?\s*([\s\S]*?)```/);
  const crudo = (m ? m[1] : texto).trim();
  const ini = crudo.indexOf("{");
  const fin = crudo.lastIndexOf("}");
  if (ini < 0 || fin < ini) throw new Error("No encontré un objeto JSON en la respuesta.");
  return JSON.parse(crudo.slice(ini, fin + 1));
}

/* ------------------------------------------------------------------ */
/* Canva                                                               */
/* ------------------------------------------------------------------ */

/** Texto plano de una lista, con viñeta que Canva respeta al reemplazar. */
const lista = (xs) => (xs ?? []).map((x) => `• ${x}`).join("\n");

/**
 * Campos de la plantilla maestra en Canva. Los mismos nombres sirven para:
 *  a) Autofill de una Brand Template (campos de datos con estos nombres), o
 *  b) reemplazo de marcadores {{campo}} en una copia del diseño maestro.
 */
export function camposCanva(pIn) {
  const p = normalizar(pIn);
  const t = totales(p);
  const c = {
    numero: p.numero + (p.version > 1 ? ` · v${p.version}` : ""),
    fecha: fechaCorta(p.fecha),
    valido_hasta: fechaCorta(p.validoHasta),
    cliente: p.cliente.negocio,
    contacto: p.cliente.contacto ?? "",
    titulo: p.titulo,
    resumen: p.resumen ?? "",
    forma_de_pago: p.condiciones?.formaDePago ?? "",
    plazo: p.condiciones?.plazoEntrega ?? "",
    incluye: lista(p.condiciones?.incluye),
    no_incluye: lista(p.condiciones?.noIncluye),
    notas: lista(p.condiciones?.notas),
  };
  p.planes.forEach((plan, i) => {
    const k = `plan${i + 1}`;
    c[`${k}_nombre`] = plan.nombre;
    c[`${k}_descripcion`] = plan.descripcion ?? "";
    c[`${k}_funciones`] = plan.funcionalidades.map((f) => `${f.titulo}. ${f.descripcion}`).join("\n");
    c[`${k}_funciones_cortas`] = lista(plan.funcionalidades.map((f) => f.titulo));
    c[`${k}_pago_unico`] = t[i].pagoUnico ? importe(t[i].pagoUnico, p.moneda) : "—";
    c[`${k}_abono`] = t[i].abonoMensual ? `${importe(t[i].abonoMensual, p.moneda)} / mes` : "—";
    c[`${k}_abono_incluye`] = lista(plan.abonoIncluye);
  });
  return c;
}

/** Cuerpo `data` para la herramienta autofill-design (o el endpoint de Autofill). */
export function datosAutofill(p, { logoAssetId } = {}) {
  const data = Object.fromEntries(Object.entries(camposCanva(p)).map(([k, v]) => [k, { type: "text", text: v || " " }]));
  if (logoAssetId) data.logo_cliente = { type: "image", asset_id: logoAssetId };
  return data;
}

/**
 * Paso 2 — diseño. Consigna para Claude con el conector de Canva activo.
 * Dos caminos: Autofill de Brand Template (Pro, recomendado) o copia del
 * diseño maestro + reemplazo de marcadores (todos los planes).
 */
export function consignaCanva(pIn, { plantillaId, disenoMaestroId, logoUrl } = {}) {
  const p = normalizar(pIn);
  const campos = camposCanva(p);
  const titulo = `Presupuesto ${p.numero} v${p.version} · ${p.cliente.negocio}`;
  const pasos = plantillaId
    ? [
        `1. Con la herramienta de Canva, consultá los campos de la plantilla de marca ${plantillaId} (get-brand-template-dataset).`,
        `2. Ejecutá autofill-design con brand_template_id ${plantillaId}, título «${titulo}» y los datos de abajo. Si un campo no existe en la plantilla, omitilo y avisame.`,
      ]
    : [
        `1. Con la herramienta de Canva, copiá el diseño maestro ${disenoMaestroId ?? "«MC · Presupuesto maestro»"} (copy-design) con el título «${titulo}».`,
        "2. En la copia, abrí una transacción de edición y reemplazá cada marcador {{campo}} por su valor. Confirmá los cambios (commit).",
      ];
  return [
    `Armá en Canva el presupuesto ${p.numero} (versión ${p.version}) para ${p.cliente.negocio}.`,
    "",
    ...pasos,
    `3. Dejá ${p.planes.length === 1 ? "solo las páginas de 1 plan" : `las columnas de ${p.planes.length} planes`} y eliminá las páginas o bloques de planes que no se usan. El documento final tiene entre 1 y 3 páginas.`,
    logoUrl
      ? `4. Subí el logo del cliente desde ${logoUrl} (upload-asset-from-url) y colocalo en el marcador «LOGO CLIENTE».`
      : "4. No hay logo del cliente: dejá el nombre del negocio en el lugar del logo.",
    "5. No cambies tipografías, colores ni márgenes de la plantilla. No agregues imágenes ni textos que no estén abajo.",
    "6. Mostrame la vista previa (get-design-thumbnail) y pasame el enlace de edición. No exportes hasta que lo apruebe.",
    "7. Cuando lo apruebe, exportalo a PDF (export-design, formato pdf) y pasame el enlace de descarga (vence a las 24 h).",
    "",
    "Datos:",
    JSON.stringify(campos, null, 2),
  ].join("\n");
}
