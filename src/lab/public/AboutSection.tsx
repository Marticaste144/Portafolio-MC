import { motion, useReducedMotion } from "framer-motion";
import { profile } from "../../data/profile";
import { EDUCATION, LANGUAGES, TECH } from "../data/about";
import { ease, reveal } from "../motion";
import { Icon } from "../ui/Icon";

/*
 * Sobre mí: ingeniería y creatividad como una sola forma de trabajar.
 * La parte creativa no se declara con una ilustración: se ve en el diseño. La
 * única figura es la curva de movimiento real de este sitio, dibujada como se
 * diseña (con sus manejadores) y escrita como se programa.
 */

/** Curva --ease-out del sistema: cubic-bezier(0.23, 1, 0.32, 1). */
const P = { x0: 64, y0: 236, w: 232, h: 200 };
const pt = (x: number, y: number) => [P.x0 + x * P.w, P.y0 - y * P.h] as const;
const [ax, ay] = pt(0, 0);
const [c1x, c1y] = pt(0.23, 1);
const [c2x, c2y] = pt(0.32, 1);
const [bx, by] = pt(1, 1);

function EasingStudy() {
  const reduce = useReducedMotion();
  const draw = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { pathLength: 0 },
          whileInView: { pathLength: 1 },
          viewport: { once: true, amount: 0.6 },
          transition: { duration: 1.1, ease: ease.inOut, delay },
        };
  return (
    <figure className="min-w-0">
      <div className="slab relative overflow-hidden rounded-[var(--r-xl)]">
        <svg viewBox="0 0 360 288" className="block h-auto w-full" role="img" aria-labelledby="curva-titulo">
          <title id="curva-titulo">Curva de aceleración cubic-bezier(0.23, 1, 0.32, 1), con sus dos puntos de control</title>
          <defs>
            <pattern id="cuadricula" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M16 0H0V16" fill="none" stroke="var(--mc-hairline)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="360" height="288" fill="url(#cuadricula)" opacity="0.7" />
          {/* Ejes */}
          <path d={`M${ax} ${P.y0 - P.h - 8}V${ay}H${bx + 8}`} fill="none" stroke="var(--mc-hairline-strong)" strokeWidth="1.25" />
          <text x={ax} y={ay + 22} className="fill-fg-3 font-code text-[10px]">
            tiempo
          </text>
          <text x={ax - 12} y={P.y0 - P.h - 14} className="fill-fg-3 font-code text-[10px]">
            avance
          </text>
          {/* Recorrido lineal de referencia */}
          <path d={`M${ax} ${ay}L${bx} ${by}`} stroke="var(--mc-hairline-strong)" strokeWidth="1" strokeDasharray="3 5" />
          {/* Manejadores */}
          <motion.path d={`M${ax} ${ay}L${c1x} ${c1y}`} stroke="var(--mc-fg-3)" strokeWidth="1.25" fill="none" {...draw(0.1)} />
          <motion.path d={`M${bx} ${by}L${c2x} ${c2y}`} stroke="var(--mc-fg-3)" strokeWidth="1.25" fill="none" {...draw(0.1)} />
          {/* La curva */}
          <motion.path
            d={`M${ax} ${ay}C${c1x} ${c1y} ${c2x} ${c2y} ${bx} ${by}`}
            fill="none"
            stroke="var(--mc-brand)"
            strokeWidth="3"
            strokeLinecap="round"
            {...draw(0.35)}
          />
          {/* Puntos: extremos redondos, controles cuadrados (el punto de MC) */}
          <circle cx={ax} cy={ay} r="4.5" fill="var(--mc-canvas)" stroke="var(--mc-fg)" strokeWidth="1.5" />
          <circle cx={bx} cy={by} r="4.5" fill="var(--mc-canvas)" stroke="var(--mc-fg)" strokeWidth="1.5" />
          <rect x={c1x - 5} y={c1y - 5} width="10" height="10" rx="2" fill="var(--mc-brand)" />
          <rect x={c2x - 5} y={c2y - 5} width="10" height="10" rx="2" fill="var(--mc-brand)" />
          <text x={c1x - 4} y={c1y - 12} className="fill-fg-2 font-code text-[10px]">
            0.23, 1
          </text>
          <text x={c2x + 10} y={c2y + 18} className="fill-fg-2 font-code text-[10px]">
            0.32, 1
          </text>
        </svg>
      </div>
      <figcaption className="mt-4 flex flex-col gap-1">
        <code className="font-code text-[0.875rem] text-fg">cubic-bezier(0.23, 1, 0.32, 1)</code>
        <span className="t-caption">La curva con la que se mueve este sitio: se ajusta a ojo y se escribe en código.</span>
      </figcaption>
    </figure>
  );
}

export function AboutSection() {
  return (
    <section id="sobre-mi" tabIndex={-1} aria-labelledby="sobre-titulo" className="outline-none">
      <div className="mx-auto max-w-[76rem] px-5 py-24 sm:px-8 lg:py-32">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <motion.div className="min-w-0 lg:col-span-7" {...reveal}>
            <p className="t-label text-brand-ink">Sobre mí</p>
            <h2 id="sobre-titulo" className="t-h1 mt-3 max-w-[17ch] text-fg">
              Ingeniería y creatividad, en el mismo proyecto<span className="text-brand">.</span>
            </h2>
            <p className="t-lead mt-6 max-w-[46ch]">
              Soy estudiante avanzada de Ingeniería en Sistemas de Información y Técnica en Programación. El arte, la pintura y el diseño también forman parte de lo que me interesa.
            </p>
            <p className="t-body mt-4 max-w-[52ch]">
              La formación técnica pone la estructura: datos ordenados, sistemas que se pueden mantener y decisiones que se pueden explicar. La mirada artística suma lo que no entra en un diagrama: cómo se ve, cómo se siente usarlo y qué tan claro le resulta a quien no es técnico. Por eso cada proyecto que desarrollo busca ser funcional, intuitivo y visualmente cuidado.
            </p>
          </motion.div>
          <motion.div className="mx-auto w-full max-w-[26rem] min-w-0 lg:col-span-5 lg:max-w-none" {...reveal} transition={{ ...reveal.transition, delay: 0.08 }}>
            <EasingStudy />
          </motion.div>
        </div>

        {/* Formación, tecnologías e idiomas */}
        <div id="formacion" className="mt-24 grid gap-14 border-t border-hairline pt-14 lg:mt-32 lg:grid-cols-12 lg:gap-10">
          <motion.div className="min-w-0 lg:col-span-4" {...reveal}>
            <h3 className="t-h2 text-fg">Formación</h3>
            <ol className="mt-6 space-y-6">
              {EDUCATION.map((e) => (
                <li key={e.title} className="border-l-2 border-brand pl-4">
                  <p className="font-heading text-[1.1875rem] leading-snug font-semibold tracking-[-0.01em] text-fg">{e.title}</p>
                  {e.status && <p className="mt-1 text-[0.9375rem] font-medium text-brand-ink">{e.status}</p>}
                  {e.place && <p className="t-caption mt-1">{e.place}</p>}
                </li>
              ))}
            </ol>

            <h3 className="t-h3 mt-12 text-fg">Idiomas</h3>
            <ul className="mt-3 divide-y divide-hairline border-y border-hairline">
              {LANGUAGES.map((l) => (
                <li key={l.name} className="flex items-baseline justify-between gap-4 py-2.5">
                  <span className="text-fg">{l.name}</span>
                  <span className="t-caption">{l.level}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
              <a href={profile.cvUrl} download className="link inline-flex min-h-11 items-center gap-1.5 font-medium">
                <Icon name="download" size={17} />
                Descargar CV
              </a>
              {profile.linkedinUrl && (
                <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center gap-1.5 font-medium">
                  LinkedIn
                  <Icon name="arrowUpRight" size={16} />
                  <span className="sr-only">(se abre en una pestaña nueva)</span>
                </a>
              )}
            </div>
          </motion.div>

          <motion.div className="min-w-0 lg:col-span-8" {...reveal} transition={{ ...reveal.transition, delay: 0.06 }}>
            <h3 className="t-h2 text-fg">Con qué trabajo</h3>
            <p className="t-body mt-3 max-w-[52ch]">Las herramientas que uso en proyectos reales, del diseño de la interfaz a la base de datos y la publicación.</p>
            <ul className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
              {TECH.map((g) => (
                <li key={g.id} className="min-w-0 border-t border-hairline pt-3">
                  <h4 className="t-caption font-medium">{g.title}</h4>
                  <p className="mt-2 text-[1rem] leading-relaxed text-fg">{g.items.join(", ")}</p>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
