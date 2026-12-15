import { motion } from "framer-motion";
import { useId, useState } from "react";
import { profile } from "../../data/profile";
import { AREAS, EDUCATION, LANGUAGES, TECH, type AreaIcon } from "../data/about";
import { reveal, revealItem } from "../motion";
import { Icon, type IconName } from "../ui/Icon";

/*
 * Sobre mí: ingeniería y creatividad como una sola forma de trabajar.
 * Sin ilustraciones ni figuras técnicas: la parte creativa se ve en el diseño
 * del sitio. Debajo, dos columnas compactas (formación / áreas) y el perfil
 * técnico completo en un desplegable para quien lo quiera ver.
 */

const AREA_ICON: Record<AreaIcon, IconName> = {
  design: "design",
  code: "code",
  shield: "shield",
  plug: "plug",
  gauge: "gauge",
};

function TechDisclosure() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="tech-disclosure mt-14 border-t border-hairline lg:mt-16" data-open={open || undefined}>
      <h3 className="m-0">
        <button
          type="button"
          className="tech-trigger group flex w-full items-center justify-between gap-6 py-6 text-left"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="min-w-0">
            <span className="t-h3 block text-fg">Tecnologías y herramientas</span>
            <span className="t-caption mt-1 block">Conocé mi perfil técnico en detalle</span>
          </span>
          <span className="tech-chevron grid size-10 shrink-0 place-items-center rounded-full border border-hairline-strong text-fg-2">
            <Icon name="chevronDown" size={18} />
          </span>
        </button>
      </h3>
      <div id={panelId} className="tech-panel" role="region" aria-label="Tecnologías y herramientas">
        <div className="min-h-0 overflow-hidden">
          <ul className="grid gap-x-10 gap-y-8 pt-2 pb-10 sm:grid-cols-2 lg:grid-cols-3">
            {TECH.map((g) => (
              <li key={g.id} className="min-w-0">
                <h4 className="t-caption font-medium">{g.title}</h4>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={g.title}>
                  {g.items.map((t) => (
                    <li key={t} className="tech-tag">
                      {t}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function AboutSection() {
  return (
    <section id="sobre-mi" tabIndex={-1} aria-labelledby="sobre-titulo" className="outline-none">
      <div className="mx-auto max-w-[76rem] px-5 py-24 sm:px-8 lg:py-32">
        <motion.div className="grid gap-6 lg:grid-cols-12 lg:gap-16" {...reveal}>
          <div className="min-w-0 lg:col-span-6">
            <p className="t-label text-brand-ink">Sobre mí</p>
            <h2 id="sobre-titulo" className="t-h1 mt-3 max-w-[17ch] text-fg">
              Ingeniería y creatividad, en el mismo proyecto<span className="text-brand">.</span>
            </h2>
          </div>
          <div className="min-w-0 lg:col-span-6 lg:pt-9">
            <p className="t-lead max-w-[46ch]">
              Soy estudiante avanzada de Ingeniería en Sistemas de Información y Técnica en Programación. El arte, la pintura y el diseño también forman parte de lo que me interesa.
            </p>
            <p className="t-body mt-4 max-w-[56ch]">
              La formación técnica pone la estructura: datos ordenados, sistemas que se pueden mantener y decisiones que se pueden explicar. La mirada artística suma lo que no entra en un diagrama: cómo se ve, cómo se siente usarlo y qué tan claro le resulta a quien no es técnico. Por eso cada proyecto que desarrollo busca ser funcional, intuitivo y visualmente cuidado.
            </p>
          </div>
        </motion.div>

        {/* Formación e idiomas | áreas de conocimiento */}
        <div id="formacion" className="mt-16 grid gap-12 border-t border-hairline pt-12 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14 lg:mt-20 lg:gap-24 lg:pt-14">
          <motion.div className="min-w-0" {...reveal}>
            <h3 className="t-h3 text-fg">Formación</h3>
            <ol className="mt-5 space-y-5">
              {EDUCATION.map((e) => (
                <li key={e.title} className="border-l-2 border-brand pl-4">
                  <p className="font-heading text-[1.125rem] leading-snug font-semibold tracking-[-0.01em] text-fg">{e.title}</p>
                  {e.status && <p className="mt-1 text-[0.9375rem] font-medium text-brand-ink">{e.status}</p>}
                  {e.place && <p className="t-caption mt-0.5">{e.place}</p>}
                </li>
              ))}
            </ol>

            <h3 className="t-h3 mt-10 text-fg">Idiomas</h3>
            <ul className="languages mt-4 grid grid-cols-3 gap-4">
              {LANGUAGES.map((l) => (
                <li key={l.name} className="min-w-0">
                  <span className="block font-medium text-fg">{l.name}</span>
                  <span className="t-caption block">{l.level}</span>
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

          <motion.div className="min-w-0" {...reveal} transition={{ ...reveal.transition, delay: 0.06 }}>
            <h3 className="t-h3 text-fg">Áreas de conocimiento</h3>
            <ul className="areas mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {AREAS.map((a, i) => (
                <motion.li key={a.id} className="flex min-w-0 gap-3.5" {...revealItem(i)}>
                  <span className="area-icon grid size-9 shrink-0 place-items-center rounded-[var(--r-md)] text-brand-ink">
                    <Icon name={AREA_ICON[a.icon]} size={19} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium leading-snug text-fg">{a.title}</span>
                    <span className="t-caption mt-0.5 block">{a.text}</span>
                  </span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>

        <TechDisclosure />
      </div>
    </section>
  );
}
