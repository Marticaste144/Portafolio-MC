/**
 * Demo de presupuestos (prueba de concepto, Grupo C).
 *
 * Qué hace de verdad: arma el contenido, valida, muestra la vista previa,
 * genera las consignas y los datos para Claude + Canva, y guarda versiones
 * con su PDF en este equipo, a través del puente local de server.mjs.
 * Qué NO hace: no llama a Claude ni a Canva. Esos pasos se ejecutan en Claude
 * con el conector oficial de Canva y el resultado (enlace de edición y PDF
 * exportado) se trae acá. Nada se envía a ningún servidor.
 */
import { CATEGORIAS, FUNCIONALIDADES, RUBROS, desdeCotizador, funcionalidad, rubro, rubroDesdeCotizador, sugeridas } from "../lib/biblioteca.mjs";
import { DISENO_MAESTRO_ID, MAX_PLANES, MODULOS, consignaCanva, consignaContenido, datosAutofill, importe, leerRespuestaClaude, normalizar, paginas, totales, validar } from "../lib/presupuesto.mjs";
import { CSS_DOCUMENTO, renderDocumento } from "../lib/render.mjs";
import { PRESUPUESTOS, SOLICITUDES } from "../ejemplos/datos.mjs";

document.getElementById("css-documento").textContent = CSS_DOCUMENTO;

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clonar = (x) => structuredClone(x);

/* ---------------- Estado ---------------- */

const CLAVE = "mc-presupuestos-demo:v1";
const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null") ?? {};
const estado = {
  solicitudId: guardado.solicitudId ?? SOLICITUDES[0].id,
  paso: guardado.paso ?? 1,
  borradores: guardado.borradores ?? {},
  instrucciones: guardado.instrucciones ?? {},
  canva: guardado.canva ?? { plantillaId: "", disenoMaestroId: DISENO_MAESTRO_ID, logoUrl: "" },
  editUrl: guardado.editUrl ?? {},
};
const persistir = () =>
  localStorage.setItem(CLAVE, JSON.stringify({ ...estado }));

const PRESETS = {
  auto: { nombre: "Automático (según planes y funcionalidades)", paginas: null },
  una: { nombre: "Todo en una página", paginas: [["propuesta", "alcance", "planes", "condiciones"]] },
  dos: { nombre: "Propuesta + alcance / Inversión + condiciones", paginas: [["propuesta", "alcance"], ["planes", "condiciones"]] },
  decision: { nombre: "Propuesta + planes + condiciones / Qué incluye", paginas: [["propuesta", "planes", "condiciones"], ["alcance"]] },
  tres: { nombre: "Propuesta + planes / Qué incluye / Condiciones", paginas: [["propuesta", "planes"], ["alcance"], ["condiciones"]] },
};

const solicitud = () => SOLICITUDES.find((s) => s.id === estado.solicitudId);

function borradorInicial(s) {
  const r = rubroDesdeCotizador(s.rubros);
  const n = String(101 + SOLICITUDES.indexOf(s)).padStart(4, "0");
  return {
    numero: `MC-2026-${n}`,
    version: 1,
    fecha: new Date().toISOString().slice(0, 10),
    moneda: "ARS",
    solicitudId: s.id,
    cliente: { negocio: s.business_name, contacto: s.contact_name, rubro: r },
    titulo: "",
    resumen: "",
    planes: [{ nombre: "Propuesta", descripcion: "", funcionalidades: desdeCotizador(s.features, r).map((f) => f.id), pagoUnico: null, abonoMensual: null, abonoIncluye: [] }],
    condiciones: { formaDePago: "", plazoEntrega: "", validezDias: 30, incluye: [], noIncluye: [], notas: [] },
  };
}

function borrador() {
  const s = solicitud();
  estado.borradores[s.id] ??= borradorInicial(s);
  return estado.borradores[s.id];
}

/* ---------------- Utilidades de UI ---------------- */

let tAviso;
function avisar(msg) {
  const el = $("#aviso");
  el.textContent = msg;
  el.dataset.visible = "true";
  clearTimeout(tAviso);
  tAviso = setTimeout(() => (el.dataset.visible = "false"), 2600);
}

async function copiar(texto, que) {
  try {
    await navigator.clipboard.writeText(texto);
    avisar(`${que} copiado. Pegalo en Claude.`);
  } catch {
    avisar("No pude copiar al portapapeles: seleccioná el texto y copialo a mano.");
  }
}

const idFunc = (f) => (typeof f === "string" ? f : f.id);

/* ---------------- Vista previa ---------------- */

function renderVista() {
  const p = borrador();
  const cont = $("#hojas");
  const errores = validar(p);
  try {
    const listo = { ...p, titulo: p.titulo || "Título del presupuesto", planes: p.planes.map((x) => ({ ...x, nombre: x.nombre || "Plan" })) };
    cont.innerHTML = renderDocumento(listo, { demo: true });
    const n = paginas(listo).length;
    $("#paginas-info").textContent = `${n} ${n === 1 ? "página" : "páginas"}${errores.length ? " · borrador incompleto" : ""}`;
    marcarDesbordes(cont);
  } catch (e) {
    cont.innerHTML = `<p class="error">${esc(e.message)}</p>`;
  }
}

/** Señala la hoja cuyo contenido no entra en A4 (no se recorta en silencio). */
function marcarDesbordes(cont) {
  requestAnimationFrame(() => {
    let alguna = false;
    cont.querySelectorAll(".hoja").forEach((h) => {
      // Si el contenido no entra, empuja el pie fuera del área útil de la hoja (que lo recorta).
      const pie = h.querySelector(".pie");
      const desborda = pie.offsetTop + pie.offsetHeight > h.clientHeight - parseFloat(getComputedStyle(h).paddingBottom) + 1;
      h.dataset.desborda = desborda ? "true" : "false";
      alguna ||= desborda;
    });
    if (alguna) $("#paginas-info").textContent += " · hay contenido que no entra: sumá una página o acortá textos";
  });
}

/* ---------------- Panel: pasos ---------------- */

const PASOS = ["Contenido", "Canva", "PDF y versiones"];

function renderPasos() {
  $("#pasos").innerHTML = PASOS.map(
    (t, i) =>
      `<button type="button" class="paso" data-paso="${i + 1}" aria-current="${estado.paso === i + 1 ? "step" : "false"}"><span class="paso__n">${i + 1}</span>${t}</button>`,
  ).join("");
}

function renderSolicitudes() {
  $("#solicitudes").innerHTML = SOLICITUDES.map((s) => {
    const r = rubro(rubroDesdeCotizador(s.rubros));
    const b = estado.borradores[s.id];
    return `<li><button type="button" class="solicitud" data-solicitud="${s.id}" aria-current="${s.id === estado.solicitudId}">
      <span class="solicitud__negocio">${esc(s.business_name)}</span>
      <span class="solicitud__meta">${esc(r.nombre)} · ${esc(s.contact_name)}</span>
      <span class="solicitud__estado">${b ? `Borrador ${esc(b.numero)}` : "Sin presupuesto"}</span>
    </button></li>`;
  }).join("");
}

function campo(label, html, ayuda = "") {
  return `<label class="campo"><span class="campo__label">${label}</span>${html}${ayuda ? `<span class="campo__ayuda">${ayuda}</span>` : ""}</label>`;
}

function panelContenido() {
  const s = solicitud();
  const p = borrador();
  const errores = validar(normalizar(p));
  const instr = estado.instrucciones[s.id] ?? s.instrucciones ?? "";
  const preset = Object.entries(PRESETS).find(([, v]) => JSON.stringify(v.paginas) === JSON.stringify(p.paginas ?? null))?.[0] ?? "auto";
  const ejemplo = PRESUPUESTOS.find((x) => x.solicitudId === s.id);

  return `
  <section class="bloque" aria-labelledby="t-sol">
    <div class="bloque__cab"><h2 id="t-sol" class="t-h">${esc(s.business_name)}</h2><span class="chip">${esc(s.estado)}</span></div>
    <p class="cita">${esc(s.comments)}</p>
    <p class="nota">Pidió: ${s.features.map((f) => `<span class="tag">${esc(FUNCIONALIDADES.find((x) => x.cotizador === f)?.titulo ?? f)}</span>`).join(" ")}</p>
  </section>

  <section class="bloque" aria-labelledby="t-claude">
    <h2 id="t-claude" class="t-h">1 · Redactar con Claude</h2>
    ${campo("Tus instrucciones", `<textarea data-instr rows="3">${esc(instr)}</textarea>`, "Precios, cantidad de planes, plazos y lo que quieras destacar. Claude no inventa importes.")}
    <div class="fila">
      <button type="button" class="btn btn--primario" data-accion="copiar-consigna">Copiar consigna para Claude</button>
      ${ejemplo ? `<button type="button" class="btn btn--quiet" data-accion="cargar-ejemplo">Cargar ejemplo preparado</button>` : ""}
    </div>
    ${campo("Respuesta de Claude (JSON)", `<textarea data-respuesta rows="4" placeholder='Pegá acá lo que respondió Claude: { "titulo": …, "planes": [ … ] }'></textarea>`)}
    <div class="fila"><button type="button" class="btn btn--secundario" data-accion="aplicar-respuesta">Aplicar respuesta</button></div>
  </section>

  <section class="bloque" aria-labelledby="t-datos">
    <h2 id="t-datos" class="t-h">2 · Revisar y ajustar</h2>
    <div class="grilla">
      ${campo("Número", `<input data-f="numero" value="${esc(p.numero)}">`)}
      ${campo("Versión", `<input data-f="version" type="number" min="1" value="${p.version}" readonly aria-readonly="true">`, "Cambia sola al guardar una versión nueva.")}
      ${campo("Moneda", `<select data-f="moneda">${["ARS", "USD"].map((m) => `<option ${p.moneda === m ? "selected" : ""}>${m}</option>`).join("")}</select>`, "Una sola moneda por presupuesto.")}
      ${campo("Rubro", `<select data-f="cliente.rubro">${RUBROS.map((r) => `<option value="${r.id}" ${p.cliente.rubro === r.id ? "selected" : ""}>${esc(r.nombre)}</option>`).join("")}</select>`)}
      ${campo("Negocio", `<input data-f="cliente.negocio" value="${esc(p.cliente.negocio)}">`)}
      ${campo("Contacto", `<input data-f="cliente.contacto" value="${esc(p.cliente.contacto)}">`)}
      ${campo("Logo del cliente (URL o archivo)", `<input data-f="cliente.logo" value="${esc(p.cliente.logo?.startsWith("data:") ? "(archivo cargado)" : (p.cliente.logo ?? ""))}" placeholder="https://…/logo.png"><input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" data-logo class="archivo">`, "En Canva se sube con upload-asset-from-url (necesita una URL pública).")}
      ${campo("Validez (días)", `<input data-f="condiciones.validezDias" type="number" min="1" value="${p.condiciones.validezDias ?? ""}">`)}
    </div>
    ${campo("Título", `<input data-f="titulo" value="${esc(p.titulo)}" maxlength="90">`)}
    ${campo("Propuesta (resumen)", `<textarea data-f="resumen" rows="3">${esc(p.resumen)}</textarea>`)}

    <div class="bloque__cab"><h3 class="t-sub">Planes</h3>
      <button type="button" class="btn btn--quiet btn--sm" data-accion="agregar-plan" ${p.planes.length >= MAX_PLANES ? "disabled" : ""}>Agregar plan</button></div>
    ${p.planes.map((pl, i) => panelPlan(pl, i, p)).join("")}

    <h3 class="t-sub">Condiciones comerciales</h3>
    <div class="grilla">
      ${campo("Forma de pago", `<textarea data-f="condiciones.formaDePago" rows="2">${esc(p.condiciones.formaDePago)}</textarea>`)}
      ${campo("Plazo de entrega", `<textarea data-f="condiciones.plazoEntrega" rows="2">${esc(p.condiciones.plazoEntrega)}</textarea>`)}
      ${campo("Incluye (uno por línea)", `<textarea data-lista="condiciones.incluye" rows="3">${esc((p.condiciones.incluye ?? []).join("\n"))}</textarea>`)}
      ${campo("No incluye (uno por línea)", `<textarea data-lista="condiciones.noIncluye" rows="3">${esc((p.condiciones.noIncluye ?? []).join("\n"))}</textarea>`)}
      ${campo("Notas (una por línea)", `<textarea data-lista="condiciones.notas" rows="2">${esc((p.condiciones.notas ?? []).join("\n"))}</textarea>`)}
    </div>

    <h3 class="t-sub">Páginas</h3>
    ${campo("Estructura", `<select data-preset>${Object.entries(PRESETS).map(([k, v]) => `<option value="${k}" ${preset === k ? "selected" : ""}>${esc(v.nombre)}</option>`).join("")}</select>`, "Automático: la extensión se adapta al contenido, sin portada. El orden fino y los cambios de diseño se hacen en Canva.")}
    <ol class="estructura">${paginas(p).map((pg, i) => `<li><span class="nota">Página ${i + 1}</span> ${pg.map((m) => `<span class="tag">${esc(MODULOS[m.split(":")[0]])}${m.includes(":") ? ` (filas ${m.split(":")[1].replace("-", " a ")})` : ""}</span>`).join(" ")}</li>`).join("")}</ol>

    <div id="errores" class="errores" aria-live="polite">${listaErrores(errores)}</div>
  </section>`;
}

function listaErrores(errores) {
  return errores.length
    ? `<p class="t-sub">Para completar</p><ul>${errores.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`
    : `<p class="ok">El contenido está completo. Seguí con el paso Canva.</p>`;
}

function panelPlan(pl, i, p) {
  const sel = new Set(pl.funcionalidades.map(idFunc));
  const sug = new Set(rubro(p.cliente.rubro).sugeridas);
  const porCat = Object.entries(CATEGORIAS).map(([cat, nombre]) => {
    const items = FUNCIONALIDADES.filter((f) => f.categoria === cat)
      .map((f) => funcionalidad(f.id, p.cliente.rubro))
      .sort((a, b) => Number(sug.has(b.id)) - Number(sug.has(a.id)));
    return `<fieldset class="cat"><legend>${esc(nombre)}</legend>${items
      .map(
        (f) => `<label class="check"><input type="checkbox" data-func="${i}" value="${f.id}" ${sel.has(f.id) ? "checked" : ""}>
          <span><b>${esc(f.titulo)}</b>${sug.has(f.id) ? ` <span class="tag tag--sug">Sugerida</span>` : ""}<br><span class="nota">${esc(f.descripcion)}</span></span></label>`,
      )
      .join("")}</fieldset>`;
  });
  const elegidas = normalizar(p).planes[i].funcionalidades;
  const t = totales(normalizar(p))[i];
  return `<fieldset class="plan" aria-label="Plan ${i + 1}">
    <div class="plan__cab"><legend class="t-sub">Plan ${i + 1}</legend>
      <div class="fila">
        <button type="button" class="btn btn--quiet btn--sm" data-accion="subir-plan" data-i="${i}" ${i === 0 ? "disabled" : ""} aria-label="Subir plan ${i + 1}">↑</button>
        <button type="button" class="btn btn--quiet btn--sm" data-accion="bajar-plan" data-i="${i}" ${i === p.planes.length - 1 ? "disabled" : ""} aria-label="Bajar plan ${i + 1}">↓</button>
        <button type="button" class="btn btn--quiet btn--sm" data-accion="duplicar-plan" data-i="${i}" ${p.planes.length >= MAX_PLANES ? "disabled" : ""}>Duplicar</button>
        <button type="button" class="btn btn--quiet btn--sm" data-accion="quitar-plan" data-i="${i}" ${p.planes.length <= 1 ? "disabled" : ""}>Quitar</button>
      </div></div>
    <div class="grilla">
      ${campo("Nombre", `<input data-plan="${i}" data-k="nombre" value="${esc(pl.nombre)}">`)}
      ${campo("Descripción", `<input data-plan="${i}" data-k="descripcion" value="${esc(pl.descripcion)}">`)}
      ${campo(`Pago único (${p.moneda})`, `<input data-plan="${i}" data-k="pagoUnico" type="number" min="0" step="1" inputmode="numeric" value="${pl.pagoUnico ?? ""}">`)}
      ${campo(`Abono mensual (${p.moneda})`, `<input data-plan="${i}" data-k="abonoMensual" type="number" min="0" step="1" inputmode="numeric" value="${pl.abonoMensual ?? ""}">`)}
      ${campo("El abono incluye (uno por línea)", `<textarea data-plan="${i}" data-k="abonoIncluye" rows="2">${esc((pl.abonoIncluye ?? []).join("\n"))}</textarea>`)}
      <label class="check check--solo"><input type="checkbox" data-plan="${i}" data-k="destacado" ${pl.destacado ? "checked" : ""}> <span>Destacar como recomendado</span></label>
    </div>
    <p class="nota tnum">Primer año: ${esc(importe(t.primerAnio, p.moneda))} (pago único + 12 abonos)</p>
    <details class="funcs-editor"><summary>Funcionalidades · ${elegidas.length} elegidas</summary>
      <div class="cats">${porCat.join("")}</div>
    </details>
    ${elegidas.length ? `<details class="funcs-editor"><summary>Personalizar textos y orden</summary><ol class="elegidas">${elegidas
      .map(
        (f, j) => `<li>
        <div class="grilla grilla--2">
          <input aria-label="Título de ${esc(f.titulo)}" data-ftxt="${i}" data-j="${j}" data-k="titulo" value="${esc(f.titulo)}">
          <input aria-label="Descripción de ${esc(f.titulo)}" data-ftxt="${i}" data-j="${j}" data-k="descripcion" value="${esc(f.descripcion)}">
        </div>
        <div class="fila"><button type="button" class="btn btn--quiet btn--sm" data-accion="subir-func" data-i="${i}" data-j="${j}" ${j === 0 ? "disabled" : ""} aria-label="Subir ${esc(f.titulo)}">↑</button>
        <button type="button" class="btn btn--quiet btn--sm" data-accion="bajar-func" data-i="${i}" data-j="${j}" ${j === elegidas.length - 1 ? "disabled" : ""} aria-label="Bajar ${esc(f.titulo)}">↓</button></div>
      </li>`,
      )
      .join("")}</ol></details>` : ""}
  </fieldset>`;
}

function panelCanva() {
  const p = normalizar(borrador());
  const errores = validar(p);
  const { plantillaId, disenoMaestroId, logoUrl } = estado.canva;
  const consigna = errores.length ? "" : consignaCanva(p, { plantillaId: plantillaId || undefined, disenoMaestroId: disenoMaestroId || undefined, logoUrl: logoUrl || undefined });
  const datos = errores.length ? "" : JSON.stringify(datosAutofill(p), null, 2);
  const url = estado.editUrl[p.numero] ?? "";
  return `
  <section class="bloque">
    <h2 class="t-h">Llevar a Canva con Claude</h2>
    <p>Este paso se hace en <b>Claude con el conector oficial de Canva</b> (claude.ai o Claude Code). La demo no llama a Canva: prepara la consigna y los datos, y después guarda el enlace de edición y el PDF que exportes.</p>
    ${errores.length ? `<div class="errores">${listaErrores(errores)}<p class="nota">Completá el paso Contenido para generar la consigna.</p></div>` : ""}
  </section>
  ${errores.length ? "" : `<section class="bloque">
    <div class="bloque__cab"><h3 class="t-sub">Con Claude Code (menos pasos)</h3>
      <button type="button" class="btn btn--primario btn--sm" data-accion="preparar-claude">Preparar para Claude Code</button></div>
    <p class="nota">Guarda el presupuesto en este equipo. Claude Code lo lee, lo arma en Canva, exporta el PDF y lo registra solo en «PDF y versiones». Solo tenés que aprobar la vista previa.</p>
    <p id="paquete-estado" class="nota" aria-live="polite"></p>
  </section>`}
  <section class="bloque">
    <h3 class="t-sub">Plantilla en tu cuenta de Canva</h3>
    <div class="grilla">
      ${campo("ID del diseño maestro (Autofill)", `<input data-canva="disenoMaestroId" value="${esc(disenoMaestroId)}" placeholder="Ej.: ${DISENO_MAESTRO_ID}">`, "Camino recomendado y probado: Autofill sobre el diseño maestro, con Canva Pro y sin publicar plantillas.")}
      ${campo("ID de la plantilla de marca (alternativa)", `<input data-canva="plantillaId" value="${esc(plantillaId)}" placeholder="Ej.: DAF…">`, "Se usa solo si dejás vacío el diseño maestro.")}
      ${campo("URL pública del logo del cliente", `<input data-canva="logoUrl" value="${esc(logoUrl)}" placeholder="https://…">`, "Opcional. Canva solo puede subir logos desde una URL pública.")}
    </div>
  </section>
  ${consigna ? `
  <section class="bloque">
    <div class="bloque__cab"><h3 class="t-sub">Consigna para Claude</h3><button type="button" class="btn btn--primario btn--sm" data-accion="copiar-canva">Copiar consigna</button></div>
    <pre class="codigo" tabindex="0">${esc(consigna)}</pre>
  </section>
  <section class="bloque">
    <details><summary class="t-sub">Datos de Autofill (JSON)</summary>
      <div class="fila"><button type="button" class="btn btn--quiet btn--sm" data-accion="copiar-datos">Copiar datos</button></div>
      <pre class="codigo" tabindex="0">${esc(datos)}</pre>
    </details>
  </section>` : ""}
  <section class="bloque">
    <h3 class="t-sub">Resultado de Canva</h3>
    ${campo("Enlace de edición que te devolvió Claude", `<input data-editurl value="${esc(url)}" placeholder="https://www.canva.com/design/…/edit" inputmode="url">`, "Se guarda con la versión para volver a editar el diseño.")}
    <span id="editurl-error" class="error" aria-live="polite"></span>
    <div class="fila">${url ? `<a class="btn btn--secundario" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Abrir en Canva</a>` : ""}
    <button type="button" class="btn btn--quiet" data-paso="3">Siguiente: PDF y versiones</button></div>
  </section>`;
}

function panelVersiones() {
  const p = borrador();
  return `
  <section class="bloque">
    <h2 class="t-h">PDF y versiones · ${esc(p.numero)}</h2>
    <p>Subí el PDF que exportó Canva. Cada versión guarda el PDF, el enlace de Canva y una copia del contenido. Una versión enviada queda congelada: los cambios van en una versión nueva.</p>
    <div class="grilla">
      ${campo("PDF exportado desde Canva", `<input type="file" accept="application/pdf" data-pdf class="archivo">`)}
      ${campo("Nota de la versión", `<input data-nota placeholder="Ej.: ajusté el plan Completo">`)}
    </div>
    <div class="fila">
      <button type="button" class="btn btn--primario" data-accion="guardar-version">Guardar versión</button>
      <button type="button" class="btn btn--quiet" data-accion="imprimir">Guardar PDF de la vista previa (respaldo)</button>
    </div>
    <p class="nota">Respaldo: si Canva no está disponible, imprimí la vista previa a PDF y subila acá con origen «vista previa».</p>
  </section>
  <section class="bloque">
    <h3 class="t-sub">Historial</h3>
    <div id="historial" class="historial"><p class="nota">Cargando…</p></div>
  </section>`;
}

function renderPanel() {
  const panel = $("#panel");
  panel.innerHTML = estado.paso === 1 ? panelContenido() : estado.paso === 2 ? panelCanva() : panelVersiones();
  if (estado.paso === 3) renderHistorial();
}

function renderTodo() {
  renderPasos();
  renderSolicitudes();
  renderPanel();
  renderVista();
  persistir();
}

/* ---------------- Versiones: puente local (server.mjs) ---------------- */

async function api(ruta, opciones = {}) {
  const r = await fetch(ruta, { ...opciones, headers: { "content-type": "application/json", ...(opciones.headers ?? {}) } });
  const cuerpo = r.headers.get("content-type")?.includes("json") ? await r.json() : null;
  if (!r.ok) throw new Error(cuerpo?.error ?? `Error ${r.status}`);
  return cuerpo;
}

const versionesDe = (numero) => api(`/api/versiones?numero=${encodeURIComponent(numero)}`);
const urlDe = (v) => `/api/versiones/${encodeURIComponent(v.id)}.pdf`;
let ultimoHistorial = "";

async function renderHistorial({ silencioso = false } = {}) {
  const p = borrador();
  let vs;
  try {
    vs = await versionesDe(p.numero);
  } catch (e) {
    if (!silencioso) $("#historial") && ($("#historial").innerHTML = `<p class="error">${esc(e.message)}</p>`);
    return;
  }
  const cont = $("#historial");
  if (!cont) return;
  const firma = JSON.stringify(vs.map((v) => [v.id, v.estado]));
  if (silencioso && firma === ultimoHistorial) return;
  const nuevas = silencioso && ultimoHistorial && firma !== ultimoHistorial;
  ultimoHistorial = firma;
  if (nuevas) avisar("El historial se actualizó.");
  if (!vs.length) {
    cont.innerHTML = `<p class="nota">Todavía no hay versiones guardadas de este presupuesto.</p>`;
    return;
  }
  cont.innerHTML = `<table class="tabla"><thead><tr><th>Versión</th><th>Guardada</th><th>Origen</th><th>Estado</th><th><span class="sr">Acciones</span></th></tr></thead><tbody>${vs
    .map(
      (v) => `<tr>
      <td><b>v${v.version}</b>${v.nota ? `<br><span class="nota">${esc(v.nota)}</span>` : ""}</td>
      <td class="tnum">${new Date(v.guardada).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}${v.registradaPor === "claude-code" ? `<br><span class="nota">Registrada por Claude Code</span>` : ""}</td>
      <td>${v.editUrl ? `<a href="${esc(v.editUrl)}" target="_blank" rel="noopener noreferrer">Editar en Canva</a>` : v.origen === "canva" ? "Canva" : "Vista previa"}<br><span class="nota">${esc(v.archivo)} · ${Math.round(v.bytes / 1024)} KB</span></td>
      <td><span class="chip ${v.estado === "enviada" ? "chip--ok" : ""}">${v.estado === "enviada" ? "Enviada · congelada" : "Borrador"}</span></td>
      <td class="acciones">
        <button type="button" class="btn btn--quiet btn--sm" data-accion="ver" data-id="${esc(v.id)}">Ver</button>
        <a class="btn btn--quiet btn--sm" href="${urlDe(v)}" download="${esc(`${v.id}.pdf`)}">Descargar</a>
        ${v.estado !== "enviada" ? `<button type="button" class="btn btn--quiet btn--sm" data-accion="enviar" data-id="${esc(v.id)}">Marcar enviada</button>` : ""}
        ${v.contenido ? `<button type="button" class="btn btn--quiet btn--sm" data-accion="restaurar" data-id="${esc(v.id)}">Usar como base</button>` : ""}
      </td></tr>`,
    )
    .join("")}</tbody></table>`;
}

// Las versiones que registra Claude Code aparecen solas mientras el paso 3 está abierto.
setInterval(() => estado.paso === 3 && document.visibilityState === "visible" && renderHistorial({ silencioso: true }), 4000);

const aBase64 = (archivo) =>
  new Promise((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1]);
    r.onerror = () => mal(r.error);
    r.readAsDataURL(archivo);
  });

async function guardarVersion() {
  const p = borrador();
  const archivo = $("[data-pdf]")?.files?.[0];
  if (!archivo) return avisar("Elegí el PDF exportado desde Canva.");
  if (archivo.type !== "application/pdf" || archivo.size > 20 * 1024 * 1024) return avisar("El archivo tiene que ser un PDF de hasta 20 MB.");
  const cabecera = new TextDecoder().decode(await archivo.slice(0, 5).arrayBuffer());
  if (cabecera !== "%PDF-") return avisar("El archivo no parece un PDF válido.");
  if (validar(normalizar(p)).length) return avisar("Completá el contenido antes de guardar la versión.");
  const editUrl = estado.editUrl[p.numero] ?? "";
  try {
    const v = await api("/api/versiones", {
      method: "POST",
      body: JSON.stringify({ numero: p.numero, nota: $("[data-nota]")?.value.trim() ?? "", editUrl, origen: editUrl ? "canva" : "vista-previa", archivo: archivo.name, pdf: await aBase64(archivo), contenido: clonar(p) }),
    });
    p.version = v.version;
    avisar(`Versión ${v.version} guardada.`);
    renderTodo();
  } catch (e) {
    avisar(`No se pudo guardar: ${e.message}`);
  }
}

/** Deja el presupuesto listo para que Claude Code lo arme en Canva sin copiar y pegar. */
async function prepararParaClaude() {
  const p = normalizar(borrador());
  if (validar(p).length) return avisar("Completá el contenido antes de prepararlo.");
  const { plantillaId, disenoMaestroId, logoUrl } = estado.canva;
  const op = { plantillaId: plantillaId || undefined, disenoMaestroId: disenoMaestroId || undefined, logoUrl: logoUrl || undefined };
  try {
    const r = await api(`/api/paquetes/${p.numero}`, {
      method: "PUT",
      body: JSON.stringify({ presupuesto: p, paginas: paginas(p), campos: datosAutofill(p), consigna: consignaCanva(p, op), canva: op }),
    });
    $("#paquete-estado").innerHTML = `Listo: <code>${esc(r.archivo)}</code>. En Claude Code escribí <code>/presupuesto-canva ${esc(p.numero)}</code>.`;
    copiar(`/presupuesto-canva ${p.numero}`, "Comando");
  } catch (e) {
    avisar(`No se pudo preparar: ${e.message}`);
  }
}

/* ---------------- Acciones ---------------- */

function setRuta(obj, ruta, valor) {
  const ks = ruta.split(".");
  let o = obj;
  for (const k of ks.slice(0, -1)) o = o[k] ??= {};
  o[ks.at(-1)] = valor;
}

let tVista;
function cambio() {
  persistir();
  clearTimeout(tVista);
  tVista = setTimeout(() => {
    renderVista();
    const e = $("#errores");
    if (e) e.innerHTML = listaErrores(validar(normalizar(borrador())));
  }, 120);
}

document.addEventListener("input", (ev) => {
  const el = ev.target;
  const p = borrador();
  if (el.matches("[data-f]")) {
    let v = el.value;
    if (el.dataset.f === "cliente.logo" && v === "(archivo cargado)") return;
    if (el.type === "number") v = v === "" ? null : Number(v);
    setRuta(p, el.dataset.f, v);
    if (el.dataset.f === "condiciones.validezDias") delete p.validoHasta;
    return cambio();
  }
  if (el.matches("[data-lista]")) {
    setRuta(p, el.dataset.lista, el.value.split("\n").map((x) => x.trim()).filter(Boolean));
    return cambio();
  }
  if (el.matches("[data-plan]")) {
    const pl = p.planes[Number(el.dataset.plan)];
    const k = el.dataset.k;
    if (k === "destacado") {
      p.planes.forEach((x) => (x.destacado = false));
      pl.destacado = el.checked;
      return renderTodo();
    }
    if (k === "abonoIncluye") pl[k] = el.value.split("\n").map((x) => x.trim()).filter(Boolean);
    else if (el.type === "number") pl[k] = el.value === "" ? null : Number(el.value);
    else pl[k] = el.value;
    return cambio();
  }
  if (el.matches("[data-ftxt]")) {
    const pl = p.planes[Number(el.dataset.ftxt)];
    const j = Number(el.dataset.j);
    const f = normalizar(p).planes[Number(el.dataset.ftxt)].funcionalidades[j];
    pl.funcionalidades[j] = { id: f.id, titulo: f.titulo, descripcion: f.descripcion, [el.dataset.k]: el.value };
    return cambio();
  }
  if (el.matches("[data-instr]")) {
    estado.instrucciones[estado.solicitudId] = el.value;
    return persistir();
  }
  if (el.matches("[data-canva]")) {
    estado.canva[el.dataset.canva] = el.value.trim();
    return persistir();
  }
  if (el.matches("[data-editurl]")) {
    const v = el.value.trim();
    const okUrl = !v || /^https:\/\/(www\.)?canva\.com\/design\//.test(v);
    $("#editurl-error").textContent = okUrl ? "" : "El enlace tiene que empezar con https://www.canva.com/design/";
    if (okUrl) {
      estado.editUrl[borrador().numero] = v;
      persistir();
    }
  }
});

document.addEventListener("change", async (ev) => {
  const el = ev.target;
  const p = borrador();
  if (el.matches("[data-func]")) {
    const pl = p.planes[Number(el.dataset.func)];
    if (el.checked) pl.funcionalidades.push(el.value);
    else pl.funcionalidades = pl.funcionalidades.filter((f) => idFunc(f) !== el.value);
    const det = el.closest("details");
    renderTodo();
    // Mantener abierto el selector que se estaba usando.
    if (det) $(`[data-func="${el.dataset.func}"][value="${el.value}"]`)?.closest("details")?.setAttribute("open", "");
    $(`[data-func="${el.dataset.func}"][value="${el.value}"]`)?.focus();
    return;
  }
  if (el.matches("[data-preset]")) {
    const pr = PRESETS[el.value].paginas;
    if (pr) p.paginas = clonar(pr);
    else delete p.paginas;
    return renderTodo();
  }
  if (el.matches("[data-f='moneda'], [data-f='cliente.rubro']")) return renderTodo();
  if (el.matches("[data-logo]")) {
    const f = el.files?.[0];
    if (!f) return;
    if (f.size > 1024 * 1024) return avisar("El logo tiene que pesar menos de 1 MB.");
    p.cliente.logo = await new Promise((ok) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.readAsDataURL(f);
    });
    avisar("Logo cargado en la vista previa. Para Canva, usá una URL pública.");
    return renderTodo();
  }
});

const mover = (arr, i, d) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
};

document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-accion], [data-paso], [data-solicitud]");
  if (!b) return;
  const p = borrador();
  if (b.dataset.solicitud) {
    estado.solicitudId = b.dataset.solicitud;
    return renderTodo();
  }
  if (b.dataset.paso && !b.dataset.accion) {
    estado.paso = Number(b.dataset.paso);
    renderTodo();
    return $("#panel").focus({ preventScroll: false });
  }
  const i = Number(b.dataset.i);
  switch (b.dataset.accion) {
    case "copiar-consigna": {
      const s = solicitud();
      const { instrucciones: _i, ...datosSolicitud } = s;
      return copiar(
        consignaContenido({ solicitud: datosSolicitud, instrucciones: estado.instrucciones[s.id] ?? s.instrucciones, biblioteca: sugeridas(p.cliente.rubro).concat(FUNCIONALIDADES.filter((f) => !rubro(p.cliente.rubro).sugeridas.includes(f.id)).map((f) => funcionalidad(f.id, p.cliente.rubro))) }),
        "Consigna",
      );
    }
    case "aplicar-respuesta": {
      try {
        const r = leerRespuestaClaude($("[data-respuesta]").value);
        const desconocidas = (r.planes ?? []).flatMap((pl) => (pl.funcionalidades ?? []).map(idFunc)).filter((id) => !funcionalidad(id, p.cliente.rubro) && typeof id === "string");
        Object.assign(p, {
          titulo: r.titulo ?? p.titulo,
          resumen: r.resumen ?? p.resumen,
          planes: (r.planes ?? p.planes).slice(0, MAX_PLANES).map((pl) => ({ abonoIncluye: [], ...pl })),
          condiciones: { ...p.condiciones, ...(r.condiciones ?? {}) },
        });
        renderTodo();
        return avisar(desconocidas.length ? `Aplicado. Revisá estas funcionalidades que no están en la biblioteca: ${desconocidas.join(", ")}` : "Respuesta aplicada. Revisá importes y textos.");
      } catch (e) {
        return avisar(`No pude leer la respuesta: ${e.message}`);
      }
    }
    case "cargar-ejemplo": {
      const ej = PRESUPUESTOS.find((x) => x.solicitudId === estado.solicitudId);
      estado.borradores[estado.solicitudId] = clonar(ej);
      renderTodo();
      return avisar("Ejemplo preparado cargado (no lo generó Claude en esta sesión).");
    }
    case "agregar-plan":
      if (p.planes.length < MAX_PLANES) p.planes.push({ nombre: `Plan ${p.planes.length + 1}`, descripcion: "", funcionalidades: [], pagoUnico: null, abonoMensual: null, abonoIncluye: [] });
      return renderTodo();
    case "duplicar-plan":
      if (p.planes.length < MAX_PLANES) p.planes.splice(i + 1, 0, { ...clonar(p.planes[i]), nombre: `${p.planes[i].nombre} (copia)`, destacado: false });
      return renderTodo();
    case "quitar-plan":
      if (p.planes.length > 1) p.planes.splice(i, 1);
      return renderTodo();
    case "subir-plan":
      mover(p.planes, i, -1);
      return renderTodo();
    case "bajar-plan":
      mover(p.planes, i, 1);
      return renderTodo();
    case "subir-func":
    case "bajar-func": {
      mover(p.planes[i].funcionalidades, Number(b.dataset.j), b.dataset.accion === "subir-func" ? -1 : 1);
      renderTodo();
      return document.querySelectorAll(".plan")[i]?.querySelectorAll("details")[1]?.setAttribute("open", "");
    }
    case "copiar-canva": {
      const pn = normalizar(p);
      const { plantillaId, disenoMaestroId, logoUrl } = estado.canva;
      return copiar(consignaCanva(pn, { plantillaId: plantillaId || undefined, disenoMaestroId: disenoMaestroId || undefined, logoUrl: logoUrl || undefined }), "Consigna");
    }
    case "copiar-datos":
      return copiar(JSON.stringify(datosAutofill(normalizar(p)), null, 2), "JSON");
    case "imprimir":
      return window.print();
    case "guardar-version":
      return guardarVersion();
    case "ver": {
      const vs = await versionesDe(borrador().numero);
      const v = vs.find((x) => x.id === b.dataset.id);
      $("#visor-titulo").textContent = `${v.numero} · versión ${v.version}`;
      $("#visor-pdf").src = urlDe(v);
      return $("#visor").showModal();
    }
    case "cerrar-visor":
      return $("#visor").close();
    case "enviar": {
      const v = await api(`/api/versiones/${encodeURIComponent(b.dataset.id)}/enviar`, { method: "POST", body: "{}" });
      avisar(`Versión ${v.version} marcada como enviada. Queda congelada.`);
      return renderHistorial();
    }
    case "restaurar": {
      const vs = await versionesDe(borrador().numero);
      const v = vs.find((x) => x.id === b.dataset.id);
      estado.borradores[estado.solicitudId] = clonar(v.contenido);
      estado.paso = 1;
      renderTodo();
      return avisar(`Contenido de la versión ${v.version} cargado. Al guardar se crea una versión nueva.`);
    }
    case "preparar-claude":
      return prepararParaClaude();
  }
});

// La hoja mide 794 px (A4 a 96 ppp): se escala al ancho disponible.
new ResizeObserver(([e]) => $("#hojas").style.setProperty("--escala", String(Math.min(1, e.contentRect.width / 794)))).observe($("#hojas"));

$("#visor").addEventListener("close", () => ($("#visor-pdf").src = "about:blank"));

renderTodo();
