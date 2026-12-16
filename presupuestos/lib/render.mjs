/**
 * Renderiza el presupuesto como hojas A4 en HTML.
 *
 * Usos:
 *  - Vista previa del contenido en la demo (antes de llevarlo a Canva).
 *  - Plantilla maestra: con `marcadores: true` cada dato se reemplaza por
 *    {{campo}} para importar el PDF a Canva y convertirlo en el diseño maestro
 *    o en una Brand Template (los nombres coinciden con camposCanva()).
 *  - Respaldo: imprimir o guardar PDF desde el navegador si Canva no está disponible.
 *
 * Identidad (DESIGN.md): hoja blanca y tinta grafito; Sora en titulares, Geist
 * en el resto con cifras tabulares; violeta solo en el punto del logo y en los
 * marcadores de sección. Secciones numeradas, columna de títulos fija.
 */
import { EMISOR } from "./emisor.mjs";
import { camposCanva, filasAlcance, normalizar, paginas, MODULOS } from "./presupuesto.mjs";

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const CSS_DOCUMENTO = `
.mcq{--ink:#1b1d25;--ink2:#444855;--ink3:#5b6070;--rule:#dcdee4;--soft:#f4f5f7;--violet:#7c3aed;
  font-family:Geist,ui-sans-serif,system-ui,sans-serif;color:var(--ink);font-size:9.4pt;line-height:1.5;
  font-variant-numeric:tabular-nums;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.mcq *{box-sizing:border-box;margin:0;padding:0}
.mcq .hoja{width:210mm;height:297mm;background:#fff;padding:16mm 17mm 13mm;display:flex;flex-direction:column;overflow:hidden;position:relative;break-after:page}
.mcq .hoja:last-child{break-after:auto}
.mcq .cab{display:flex;justify-content:space-between;align-items:center;gap:8mm;padding-bottom:5mm;border-bottom:1px solid var(--rule)}
.mcq .logo{font-family:Sora,ui-sans-serif,system-ui,sans-serif;font-weight:700;letter-spacing:-.025em;font-size:20pt;line-height:1;white-space:nowrap}
.mcq .logo i{font-style:normal;color:var(--violet)}
.mcq .logo-cliente{height:13mm;max-width:70mm;display:flex;align-items:center;justify-content:flex-end}
.mcq .logo-cliente img{max-height:13mm;max-width:42mm;object-fit:contain}
.mcq .logo-cliente span{white-space:nowrap;font-family:Sora,sans-serif;font-weight:600;font-size:11pt;letter-spacing:-.02em;text-align:right;line-height:1.15}
.mcq .logo-cliente.marcador{border:1px dashed var(--ink3);border-radius:2mm;width:42mm;justify-content:center;font-size:7.5pt;color:var(--ink3);letter-spacing:.08em}
.mcq .meta{display:flex;gap:5mm;flex-wrap:wrap;margin-top:3.2mm;font-size:8pt;color:var(--ink3)}
.mcq .meta b{font-weight:600;color:var(--ink)}
.mcq .sec{display:grid;grid-template-columns:30mm 1fr;gap:5mm;margin-top:6.5mm}
.mcq .sec>h2{font-size:8.6pt;font-weight:600;letter-spacing:.01em;display:flex;align-items:baseline;gap:2.2mm;line-height:1.35}
.mcq .sec>h2::before{content:"";width:1.9mm;height:1.9mm;border-radius:.35mm;background:var(--violet);flex:none;transform:translateY(-.2mm)}
.mcq .sec>h2 small{color:var(--ink3);font-size:inherit;font-weight:600;margin-right:1.2mm}
.mcq .para{font-size:8pt;color:var(--ink3)}
.mcq .negocio{font-weight:600;font-size:10pt}
.mcq h1{font-family:Sora,ui-sans-serif,system-ui,sans-serif;font-weight:600;font-size:23pt;line-height:1.06;letter-spacing:-.035em;margin-top:3mm;text-wrap:balance;max-width:135mm}
.mcq .resumen{font-size:10.6pt;line-height:1.55;color:var(--ink2);margin-top:4mm;max-width:132mm;text-wrap:pretty}
.mcq .funcs{display:grid;grid-template-columns:1fr 1fr;gap:3.4mm 7mm}
.mcq .funcs b{display:block;font-weight:600;font-size:9.2pt;line-height:1.3}
.mcq .funcs span{display:block;color:var(--ink2);font-size:8.4pt;line-height:1.45;margin-top:.6mm}
.mcq .plan-titulo{font-size:8pt;color:var(--ink3);margin-bottom:2.4mm}
.mcq .plan-titulo + .funcs{margin-bottom:5mm}
.mcq .inv{display:grid;grid-template-columns:1fr 1fr;border-top:1.5px solid var(--ink)}
.mcq .inv>div{padding:3.2mm 0}
.mcq .inv>div+div{padding-left:6mm;border-left:1px solid var(--rule)}
.mcq .lbl{font-size:8pt;color:var(--ink3)}
.mcq .monto{font-family:Sora,sans-serif;font-weight:600;font-size:17pt;letter-spacing:-.025em;line-height:1.15;margin-top:.8mm;white-space:nowrap}
.mcq .monto small{font-family:Geist,sans-serif;font-size:8.5pt;font-weight:500;color:var(--ink3);letter-spacing:0}
.mcq .lista{list-style:none;display:grid;gap:1.1mm;font-size:8.5pt;color:var(--ink2)}
.mcq .lista li{display:flex;gap:2mm;align-items:baseline;white-space:pre-line}
.mcq .lista li::before{content:"";width:1.3mm;height:1.3mm;border-radius:.25mm;background:var(--ink3);flex:none;transform:translateY(-.2mm)}
.mcq .incluye{margin-top:2.6mm}
.mcq .planes{display:grid;gap:3.5mm}
.mcq .planes.n2{grid-template-columns:1fr 1fr}
.mcq .planes.n3{grid-template-columns:1fr 1fr 1fr}
.mcq .card{border:1px solid var(--rule);border-radius:2.6mm;padding:4mm;display:flex;flex-direction:column;gap:2.4mm;position:relative}
.mcq .card.dest{border-color:var(--ink);box-shadow:inset 0 1.4mm 0 -0.6mm var(--violet)}
.mcq .card h3{font-family:Sora,sans-serif;font-weight:600;font-size:12pt;letter-spacing:-.02em;line-height:1.2}
.mcq .card .desc{font-size:8.3pt;color:var(--ink2);line-height:1.45;min-height:2.9em}
.mcq .card .monto{font-size:13.5pt}
.mcq .card .lista{font-size:8pt;border-top:1px solid var(--rule);padding-top:2.6mm}
.mcq .tag{position:absolute;top:-2.4mm;right:3.5mm;background:var(--ink);color:#fff;font-size:6.8pt;font-weight:600;letter-spacing:.04em;padding:.7mm 2mm;border-radius:9mm}
.mcq .matriz{width:100%;border-collapse:collapse;font-size:8.3pt}
.mcq .matriz th{font-weight:600;font-size:8pt;text-align:center;padding:0 2mm 2mm;width:21mm;vertical-align:bottom}
.mcq .matriz th:first-child{width:auto}
.mcq .matriz td{border-top:1px solid var(--rule);padding:2mm 2mm 2mm 0;vertical-align:top}
.mcq .matriz td b{font-weight:600;font-size:8.9pt;display:block;line-height:1.3}
.mcq .matriz td span{display:block;color:var(--ink2);line-height:1.4;margin-top:.4mm}
.mcq .matriz td.chk{text-align:center;padding:2.6mm 2mm 0;color:var(--ink3)}
.mcq .matriz td.chk i{display:inline-block;width:2mm;height:2mm;border-radius:.4mm;background:var(--ink)}
.mcq .cond{display:grid;grid-template-columns:1fr 1fr;gap:4mm 7mm}
.mcq .cond h4{font-size:8pt;font-weight:600;color:var(--ink);margin-bottom:1.2mm}
.mcq .cond p{font-size:8.5pt;color:var(--ink2);white-space:pre-line}
.mcq .avanzar{margin-top:7mm;background:var(--soft);border-radius:2.6mm;padding:4mm 5mm;display:flex;justify-content:space-between;gap:6mm;align-items:center;font-size:8.6pt}
.mcq .avanzar b{font-weight:600}
.mcq .avanzar p+p{color:var(--ink2);text-align:right;white-space:nowrap}
.mcq .pie{margin-top:auto;padding-top:3.5mm;border-top:1px solid var(--rule);display:flex;justify-content:space-between;align-items:flex-end;font-size:7.6pt;color:var(--ink3);line-height:1.45}
.mcq .pie b{color:var(--ink);font-weight:600}
.mcq.maestro .monto{white-space:normal;overflow-wrap:anywhere;font-size:11pt}
.mcq .cont{font-weight:400;color:var(--ink3)}
.mcq .demo{margin-top:3mm;font-size:7.4pt;color:#5b21b6;background:#f3effe;border-radius:1.4mm;padding:1.2mm 2.6mm}
@page{size:A4;margin:0}
@media print{.mcq .hoja{box-shadow:none!important;margin:0!important}}
`;

/** Lista con viñetas desde el texto de camposCanva (una línea por ítem) o desde un marcador. */
function listaHTML(valor, marcadores) {
  if (marcadores) return `<ul class="lista"><li>${esc(valor)}</li></ul>`;
  const items = String(valor ?? "")
    .split("\n")
    .map((x) => x.replace(/^•\s*/, "").trim())
    .filter(Boolean);
  if (!items.length) return "";
  return `<ul class="lista">${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
}

/**
 * @param {object} pIn presupuesto
 * @param {{marcadores?:boolean, demo?:boolean}} op
 */
export function renderDocumento(pIn, op = {}) {
  const p = normalizar(pIn);
  const { marcadores = false, demo = false } = op;
  const c = camposCanva(p);
  const v = (k) => (marcadores ? `{{${k}}}` : c[k] ?? "");
  const estructura = paginas(p);
  const total = estructura.length;
  const unPlan = p.planes.length === 1;
  let n = 0;
  const num = () => String(++n).padStart(2, "0");
  let nAlcance = "";
  const numActual = () => nAlcance;

  const logoCliente = marcadores
    ? `<div class="logo-cliente marcador">{{logo_texto}}</div>`
    : p.cliente.logo
      ? `<div class="logo-cliente"><img src="${esc(p.cliente.logo)}" alt="${esc(p.cliente.negocio)}"></div>`
      : `<div class="logo-cliente"><span>${esc(p.cliente.negocio)}</span></div>`;

  const modulos = {
    propuesta: () => `
      <header class="cab">
        <div class="logo" aria-label="MC.">MC<i>.</i></div>
        ${logoCliente}
      </header>
      ${marcadores
        ? `<div class="meta"><span>{{encabezado}}</span></div>`
        : `<div class="meta">
        <span>Presupuesto <b>${esc(v("numero"))}</b></span>
        <span>Emitido el ${esc(v("fecha"))}</span>
        ${p.validoHasta ? `<span>Válido hasta el ${esc(v("valido_hasta"))}</span>` : ""}
      </div>`}
      ${demo ? `<p class="demo">Documento demostrativo: el negocio, el alcance y los importes son ficticios.</p>` : ""}
      <section class="sec">
        <p class="para">Para</p>
        <div>
          <p class="negocio">${marcadores ? "{{para}}" : `${esc(v("cliente"))}${c.contacto ? ` <span class="para">· ${esc(v("contacto"))}</span>` : ""}`}</p>
          <h1>${esc(v("titulo"))}</h1>
          ${c.resumen || marcadores ? `<p class="resumen">${esc(v("resumen"))}</p>` : ""}
        </div>
      </section>`,

    alcance: (desde = 0, hasta) => {
      const todas = filasAlcance(p);
      const filas = todas.slice(desde, hasta ?? todas.length);
      const sigue = desde > 0;
      const titulo = (t) => `${t}${sigue ? " <span class=\"cont\">(continuación)</span>" : ""}`;
      if (!unPlan && !marcadores) {
        // Varios planes: cada funcionalidad una sola vez, con los planes que la incluyen.
        const cols = p.planes.map((pl) => `<th>${esc(pl.nombre)}</th>`).join("");
        const cuerpo = filas
          .map(
            ({ f, en }) =>
              `<tr><td><b>${esc(f.titulo)}</b><span>${esc(f.descripcion)}</span></td>${p.planes
                .map((_, i) => `<td class="chk">${en.has(i) ? `<i aria-label="Incluido"></i>` : `<span aria-label="No incluido">—</span>`}</td>`)
                .join("")}</tr>`,
          )
          .join("");
        return `<section class="sec" style="grid-template-columns:1fr"><h2><span><small>${sigue ? numActual() : (nAlcance = num())}</small>${titulo("Qué incluye cada plan")}</span></h2>
          <table class="matriz"><thead><tr><th></th>${cols}</tr></thead><tbody>${cuerpo}</tbody></table></section>`;
      }
      const items = marcadores
        ? `<div><b>{{plan1_funciones}}</b></div>`
        : filas.flat().map((f) => `<div><b>${esc(f.titulo)}</b><span>${esc(f.descripcion)}</span></div>`).join("");
      return `<section class="sec"><h2><span><small>${sigue ? numActual() : (nAlcance = num())}</small>${titulo("Qué incluye")}</span></h2><div><div class="funcs">${items}</div></div></section>`;
    },

    planes: () => {
      if (unPlan) {
        const incl = listaHTML(v("plan1_abono_incluye"), marcadores);
        return `<section class="sec"><h2><span><small>${num()}</small>Inversión</span></h2><div>
          <div class="inv">
            <div><p class="lbl">Pago único · desarrollo</p><p class="monto">${esc(v("plan1_pago_unico"))}</p></div>
            <div><p class="lbl">Abono mensual</p><p class="monto">${esc(v("plan1_abono"))}</p>
              ${incl ? `<p class="lbl incluye">Incluye</p><div style="margin-top:1mm">${incl}</div>` : ""}</div>
          </div>
        </div></section>`;
      }
      const conDetalle = !estructura.some((pg) => pg.some((m) => m.startsWith("alcance")));
      const cards = p.planes
        .map((plan, i) => {
          const k = `plan${i + 1}`;
          return `<article class="card${plan.destacado ? " dest" : ""}">
            ${plan.destacado ? `<span class="tag">Recomendado</span>` : ""}
            <h3>${esc(v(`${k}_nombre`))}</h3>
            <p class="desc">${esc(v(`${k}_descripcion`))}</p>
            <div><p class="lbl">Pago único</p><p class="monto">${esc(v(`${k}_pago_unico`))}</p></div>
            <div><p class="lbl">Abono mensual</p><p class="monto">${esc(v(`${k}_abono`))}</p></div>
            ${conDetalle || marcadores ? listaHTML(v(`${k}_funciones_cortas`), marcadores) : ""}
          </article>`;
        })
        .join("");
      return `<section class="sec" style="grid-template-columns:1fr"><h2><span><small>${num()}</small>Planes e inversión</span></h2>
        <div class="planes n${p.planes.length}">${cards}</div></section>`;
    },

    condiciones: () => {
      const celda = (t, k, esLista) => {
        const val = v(k);
        if (!val && !marcadores) return "";
        return `<div><h4>${t}</h4>${esLista ? listaHTML(val, marcadores) : `<p>${esc(val)}</p>`}</div>`;
      };
      return `<section class="sec"><h2><span><small>${num()}</small>Condiciones</span></h2><div>
        <div class="cond">
          ${celda("Forma de pago", "forma_de_pago")}
          ${celda("Plazo de entrega", "plazo")}
          ${celda("Incluye", "incluye", true)}
          ${celda("No incluye", "no_incluye", true)}
          ${celda("Notas", "notas", true)}
        </div>
        <div class="avanzar"><p><b>¿Avanzamos?</b> Respondé este presupuesto y coordinamos el inicio.</p>
          <p>WhatsApp ${esc(EMISOR.whatsapp)}<br>${esc(EMISOR.email)}</p></div>
      </div></section>`;
    },
  };

  const hojas = estructura
    .map((mods, i) => {
      const cuerpo = mods.map((m) => {
        const [nombre, rango] = m.split(":");
        if (!modulos[nombre]) throw new Error(`Módulo desconocido: ${m}. Disponibles: ${Object.keys(MODULOS).join(", ")}`);
        if (nombre === "alcance" && rango) {
          const [a, b] = rango.split("-").map(Number);
          return modulos.alcance(a, b);
        }
        return modulos[nombre]();
      });
      const cabSecundaria = mods.includes("propuesta")
        ? ""
        : `<header class="cab"><div class="logo" aria-label="MC.">MC<i>.</i></div><p class="para">${esc(v("cliente"))} · ${esc(v("numero"))}</p></header>`;
      return `<section class="hoja" data-pagina="${i + 1}" aria-label="Página ${i + 1} de ${total}">
        ${cabSecundaria}${cuerpo.join("")}
        <footer class="pie"><div><b>${esc(EMISOR.nombre)}</b><br>${esc(EMISOR.actividad)}</div><p>Página ${i + 1} de ${total}</p></footer>
      </section>`;
    })
    .join("");

  return `<div class="mcq${marcadores ? " maestro" : ""}">${hojas}</div>`;
}

/** Documento HTML completo (para imprimir a PDF con Playwright o abrir suelto). */
export function documentoCompleto(p, op = {}, { fuentes = "/fonts" } = {}) {
  const ff = (fam, file, w) =>
    `@font-face{font-family:"${fam}";src:url("${fuentes}/${file}") format("woff2");font-weight:${w};font-display:block}`;
  return `<!DOCTYPE html><html lang="es-AR"><head><meta charset="utf-8"><title>${esc(p.numero)} · ${esc(p.cliente?.negocio)}</title>
<style>${ff("Sora", "sora-latin.woff2", "100 800")}${ff("Geist", "geist-latin.woff2", "100 900")}
html,body{margin:0;background:#fff}${CSS_DOCUMENTO}</style></head><body>${renderDocumento(p, op)}</body></html>`;
}
