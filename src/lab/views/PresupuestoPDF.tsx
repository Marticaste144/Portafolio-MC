import type { ReactNode } from "react";
import { profile } from "../../data/profile";
import { href } from "../router";
import { Button, ButtonLink, ThemeToggle } from "../ui/Controls";
import { Badge } from "../ui/Feedback";

/**
 * Referencia visual del presupuesto (no es el generador, que corresponde al Bloque 8).
 * La identidad del documento es fija y siempre clara: no depende del tema de la pantalla.
 * Unidades en cqi para que la hoja escale manteniendo la proporción A4.
 */
const INK = "#1b1d25";
const INK_2 = "#4a4e5b";
const INK_3 = "#6b7080";
const RULE = "#d9dbe1";
const VIOLET = "#7c3aed";
const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

function Section({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section className="mt-[5.2cqi] grid grid-cols-[15cqi_1fr] gap-[2cqi]">
      <h2 className="flex items-baseline gap-[1.4cqi] text-[1.75cqi] font-semibold tracking-[0.01em]" style={{ color: INK }}>
        <span className="inline-block size-[1.1cqi] shrink-0 translate-y-[-0.1cqi] rounded-[0.2cqi]" style={{ background: VIOLET }} aria-hidden />
        <span>
          <span className="tnum mr-[0.8cqi]" style={{ color: INK_3 }}>
            {n}
          </span>
          {title}
        </span>
      </h2>
      <div className="text-[1.85cqi] leading-[1.6]" style={{ color: INK_2 }}>
        {children}
      </div>
    </section>
  );
}

export function PresupuestoPDF() {
  const rows = [
    { c: "Diseño y desarrollo", d: "Sitio público, sistema de turnos, panel de administración. Pago único.", v: 1200000 },
    { c: "Integración de pagos", d: "Cobro de cuotas con Mercado Pago y avisos por correo.", v: 250000 },
    { c: "Mensualidad", d: "Hosting, mantenimiento, copias de seguridad y soporte.", v: 60000, per: "/ mes" },
  ];
  const initial = rows.filter((r) => !r.per).reduce((s, r) => s + r.v, 0);

  return (
    <div className="mc-ambient min-h-[100dvh] print:bg-white">
      <header className="mx-auto flex max-w-[62rem] flex-wrap items-center justify-between gap-3 px-5 pt-6 sm:px-8 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink href={href("inicio")} variant="quiet" size="sm" icon="arrowLeft">
            Laboratorio
          </ButtonLink>
          <Badge tone="brand">Referencia visual: el generador es del Bloque 8</Badge>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button size="sm" variant="secondary" icon="download" onClick={() => window.print()}>
            Imprimir o guardar PDF
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-[62rem] gap-10 px-5 pt-8 pb-32 sm:px-8 print:block print:p-0">
        {/* Hoja A4 */}
        <article
          aria-label="Presupuesto de ejemplo"
          className="pdf-sheet relative mx-auto w-full max-w-[794px] bg-white shadow-[var(--elev-4)] [container-type:inline-size] print:max-w-none print:shadow-none"
          style={{ aspectRatio: "210 / 297", color: INK, fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif" }}
        >
          <div className="absolute inset-0 flex flex-col px-[7.5cqi] pt-[7cqi] pb-[5.5cqi]">
            {/* Encabezado */}
            <header className="flex items-start justify-between">
              <span className="mc-logo !text-[#1b1d25]" style={{ fontSize: "4.6cqi" }} aria-label="MC">
                <span aria-hidden>MC</span>
                <span className="mc-logo__dot" aria-hidden>
                  .
                </span>
              </span>
              <div className="text-right text-[1.6cqi] leading-[1.55]" style={{ color: INK_3 }}>
                <p className="text-[1.75cqi] font-semibold" style={{ color: INK }}>
                  Presupuesto N.º 2026-0007
                </p>
                <p className="tnum">Emitido el 15/12/2026</p>
                <p className="tnum">Válido hasta el 14/01/2027</p>
              </div>
            </header>

            <div className="mt-[3.2cqi] flex items-center gap-[1.4cqi] rounded-[0.6cqi] px-[1.6cqi] py-[0.9cqi] text-[1.5cqi]" style={{ background: "#f1ecfe", color: "#5b21b6" }}>
              Documento demostrativo. Destinatario, alcance e importes son de ejemplo.
            </div>

            {/* Destinatario y título */}
            <div className="mt-[5cqi] grid grid-cols-[15cqi_1fr] gap-[2cqi]">
              <p className="text-[1.6cqi]" style={{ color: INK_3 }}>
                Para
              </p>
              <div>
                <p className="text-[1.85cqi] font-medium">Centro de pilates (demo)</p>
                <h1 className="mt-[2.4cqi] font-heading text-[5cqi] leading-[1.05] font-semibold tracking-[-0.04em]" style={{ color: INK }}>
                  Sistema de turnos y cobros
                </h1>
              </div>
            </div>

            <Section n="01" title="Propuesta">
              <p>
                Un sitio para presentar el centro y un sistema para que las alumnas reserven turnos, paguen la cuota online y reciban avisos. Desde el panel se administran clases, cupos y cobros.
              </p>
            </Section>

            <Section n="02" title="Alcance">
              <ul className="grid grid-cols-2 gap-x-[3cqi] gap-y-[0.6cqi]">
                {["Sitio público adaptable a celulares", "Reserva de turnos con cupos", "Fichas de alumnas", "Cobro de cuotas con Mercado Pago", "Avisos por correo", "Panel de administración"].map((i) => (
                  <li key={i} className="flex items-baseline gap-[1.2cqi]">
                    <span className="inline-block size-[0.8cqi] shrink-0 rounded-[0.15cqi]" style={{ background: INK_3 }} aria-hidden />
                    {i}
                  </li>
                ))}
              </ul>
            </Section>

            <Section n="03" title="Inversión">
              <table className="w-full border-collapse text-[1.75cqi]">
                <thead>
                  <tr style={{ color: INK_3 }}>
                    <th className="pb-[1cqi] text-left font-medium" scope="col">
                      Concepto
                    </th>
                    <th className="pb-[1cqi] text-right font-medium" scope="col">
                      Importe
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.c} style={{ borderTop: `1px solid ${RULE}` }}>
                      <td className="py-[1.3cqi] pr-[3cqi]">
                        <p className="font-medium" style={{ color: INK }}>
                          {r.c}
                        </p>
                        <p className="text-[1.6cqi]" style={{ color: INK_3 }}>
                          {r.d}
                        </p>
                      </td>
                      <td className="tnum py-[1.3cqi] text-right align-top font-medium whitespace-nowrap" style={{ color: INK }}>
                        {ars.format(r.v)} {r.per && <span style={{ color: INK_3 }}>{r.per}</span>}
                      </td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: `1.5px solid ${INK}` }}>
                    <td className="pt-[1.4cqi] font-semibold" style={{ color: INK }}>
                      Inversión inicial
                    </td>
                    <td className="tnum pt-[1.4cqi] text-right text-[2.4cqi] font-semibold tracking-[-0.02em]" style={{ color: INK }}>
                      {ars.format(initial)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </Section>

            <Section n="04" title="Plazos y pago">
              <p>Entrega estimada en 6 semanas desde la aprobación. 50 % al aceptar y 50 % al publicar. La mensualidad comienza el mes siguiente a la publicación.</p>
            </Section>

            {/* Pie */}
            <footer className="mt-auto flex items-end justify-between border-t pt-[1.8cqi] text-[1.45cqi] leading-[1.5]" style={{ borderColor: RULE, color: INK_3 }}>
              <div>
                <p className="font-medium" style={{ color: INK }}>
                  {profile.name}
                </p>
                <p>Diseño y desarrollo de sitios y sistemas web</p>
              </div>
              <p className="tnum text-right">Página 1 de 1</p>
            </footer>
          </div>
        </article>

        {/* Notas de diseño */}
        <section aria-labelledby="notas-pdf" className="mx-auto w-full max-w-[794px] print:hidden">
          <h2 id="notas-pdf" className="t-h3 text-fg">
            Decisiones para los documentos
          </h2>
          <dl className="mt-4 divide-y divide-hairline border-y border-hairline text-[0.9375rem]">
            {[
              ["Fondo", "Siempre blanco y tinta grafito: el documento no hereda el tema de la pantalla y se imprime bien en cualquier impresora."],
              ["Tipografía", "Sora en el título, como en la web; Geist para el resto, con cifras tabulares en los importes. Ambas con licencia OFL y alojadas en el propio sitio, así que se pueden incrustar en el PDF."],
              ["Violeta", "Solo en el punto del logo y en los marcadores de sección. Nunca en importes ni en bloques grandes, para que el documento se lea como comercial, no como publicidad."],
              ["Estructura", "Secciones numeradas porque en una conversación se citan («revisemos el punto 3»). Columna de títulos fija para escanear rápido."],
            ].map(([k, v]) => (
              <div key={k} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-4">
                <dt className="font-medium text-fg">{k}</dt>
                <dd className="text-fg-2">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="t-caption mt-3">
            Para incrustar las fuentes en los PDF generados, en el Bloque 8 conviene servirlas desde el proyecto en lugar de Google Fonts.
          </p>
        </section>
      </main>
    </div>
  );
}
