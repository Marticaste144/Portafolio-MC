import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { projects, type Project } from "../../data/projects";
import { dur, ease, spring } from "../motion";
import { Laptop, Phone } from "../public/Devices";
import { PublicNav } from "../public/PublicNav";
import { href } from "../router";
import { Button, ButtonLink } from "../ui/Controls";
import { Badge } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { Tooltip } from "../ui/Overlays";

/** Ángulo inicial de la galería: leve, para que se lea como objeto sin deformar las pantallas. */
const TILT = { rotateY: -22, rotateX: 11 };

/**
 * Composición fija para todos los estados: computadora a la izquierda, celular
 * a la derecha y alineado a la base, con separación. Así el celular nunca tapa
 * la pantalla de la computadora, ni en perspectiva ni de frente.
 */
function DeviceGroup({ project, tilt }: { project: Project; tilt: boolean }) {
  return (
    <motion.div
      className="absolute inset-0"
      style={{ transformStyle: "preserve-3d" }}
      initial={tilt ? false : TILT}
      animate={tilt ? TILT : { rotateY: 0, rotateX: 0 }}
      transition={spring.stage}
    >
      <div className="absolute bottom-0 left-0 w-[77%]">
        <Laptop alt={`Captura de escritorio de ${project.title}`} />
      </div>
      <motion.div
        className="absolute right-0 bottom-0 w-[19%]"
        initial={tilt ? false : { z: 60 }}
        animate={{ z: tilt ? 60 : 0 }}
        transition={spring.stage}
      >
        <Phone alt={`Captura móvil de ${project.title}`} />
      </motion.div>
    </motion.div>
  );
}

function Stage({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full" style={{ aspectRatio: "100 / 52", perspective: "1600px", perspectiveOrigin: "50% 30%" }}>
      {children}
    </div>
  );
}

function ProjectTile({ project, hidden, onOpen }: { project: Project; hidden: boolean; onOpen: (el: HTMLButtonElement) => void }) {
  return (
    <li className="group">
      <button
        type="button"
        onClick={(e) => onOpen(e.currentTarget)}
        className="block w-full rounded-[var(--r-xl)] text-left"
        aria-label={`Ver ${project.title}`}
      >
        <div className="slab relative overflow-hidden rounded-[var(--r-xl)] px-[7%] pt-[9%] pb-[7%] transition-[box-shadow,transform] duration-300 ease-[var(--ease-out)] group-hover:shadow-[var(--elev-3)] group-active:scale-[0.99]">
          <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_0%,var(--ambient-key),transparent)]" aria-hidden />
          <div className="transition-transform duration-500 ease-[var(--ease-out)] group-hover:-translate-y-1.5">
            <Stage>
              {!hidden && (
                <motion.div layoutId={`devices-${project.id}`} className="absolute inset-0" transition={spring.stage}>
                  <DeviceGroup project={project} tilt />
                </motion.div>
              )}
            </Stage>
          </div>
        </div>
        <div className="flex items-start justify-between gap-4 px-1 pt-5">
          <div>
            <span className="t-h3 block text-fg">{project.title}</span>
            <span className="t-caption mt-1 block">
              {project.category} · {project.year}
            </span>
          </div>
          <span className="glass glass--quiet grid size-10 shrink-0 place-items-center rounded-full text-fg transition-transform duration-200 group-hover:translate-x-0.5">
            <Icon name="arrowRight" size={18} className="relative z-[2]" />
          </span>
        </div>
      </button>
    </li>
  );
}

function ProjectDetail({ project, onClose }: { project: Project; onClose: () => void }) {
  const reduce = useReducedMotion();
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  // Primera oración, sin incisos entre rayas
  const summary = project.description.split(" —")[0].split(". ")[0].replace(/[.,]?$/, ".");

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detalle-titulo"
      className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain"
    >
      {/* Solo el fondo hace fundido: los dispositivos viajan opacos hasta su lugar */}
      <motion.div
        className="mc-ambient fixed inset-0"
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: dur.slow, delay: 0.15 } }}
        transition={{ duration: dur.base }}
      />
      <div className="relative mx-auto max-w-[80rem] px-5 pt-5 pb-32 sm:px-8">
        <motion.div
          className="flex items-center justify-between"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: dur.fast } }}
          transition={{ duration: dur.base, delay: 0.2 }}
        >
          <Button variant="glass" size="sm" icon="arrowLeft" onClick={onClose}>
            Proyectos
          </Button>
          <Badge tone="brand">Vista demostrativa</Badge>
        </motion.div>

        <div className="mt-8 grid items-end gap-10 lg:mt-14 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-8">
            <Stage>
              <motion.div layoutId={`devices-${project.id}`} className="absolute inset-0" transition={spring.stage}>
                <DeviceGroup project={project} tilt={false} />
              </motion.div>
            </Stage>
            {/* Galería reservada */}
            <motion.ul
              className="mt-8 grid grid-cols-4 gap-2 sm:gap-3"
              initial={{ opacity: 0, y: reduce ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: dur.slow, ease: ease.out, delay: 0.45 }}
              exit={{ opacity: 0, transition: { duration: dur.fast } }}
              aria-label="Galería de capturas (pendiente)"
            >
              {[1, 2, 3, 4].map((n) => (
                <li key={n} className="relative aspect-[16/10] overflow-hidden rounded-[var(--r-sm)] bg-surface-2 shadow-[inset_0_0_0_1px_var(--mc-hairline)]">
                  <span className="absolute inset-0 grid place-items-center text-fg-3">
                    <Icon name="image" size={16} label={`Captura ${n} pendiente`} />
                  </span>
                </li>
              ))}
            </motion.ul>
          </div>

          <motion.div
            className="lg:col-span-4 lg:pb-16"
            initial={{ opacity: 0, x: reduce ? 0 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: { duration: dur.fast } }}
            transition={{ duration: dur.slow, ease: ease.out, delay: 0.3 }}
          >
            <p className="t-caption">
              {project.category} · {project.year}
            </p>
            <h2 id="detalle-titulo" ref={titleRef} tabIndex={-1} className="t-h1 mt-2 text-fg outline-none">
              {project.title}
            </h2>
            <p className="t-body mt-4">{summary}</p>
            <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Tecnologías">
              {project.stack.map((t) => (
                <li key={t}>
                  <Badge plain>{t}</Badge>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              {project.liveUrl ? (
                <ButtonLink href={project.liveUrl} external variant="secondary" iconEnd="arrowUpRight">
                  Visitar sitio web
                </ButtonLink>
              ) : (
                <Tooltip content="Enlace pendiente de confirmar">
                  <button type="button" className="btn btn--secondary" aria-disabled="true" onClick={(e) => e.preventDefault()}>
                    Visitar sitio web
                    <Icon name="arrowUpRight" size={18} />
                  </button>
                </Tooltip>
              )}
              <ButtonLink href={href("cotizador", { ref: project.id })} iconEnd="arrowRight">
                Quiero un sistema similar
              </ButtonLink>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

export function Proyectos() {
  const [selected, setSelected] = useState<string | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const project = projects.find((p) => p.id === selected);
  const sorted = [...projects].sort((a, b) => Number(b.featured) - Number(a.featured));

  const close = () => {
    setSelected(null);
    window.setTimeout(() => opener.current?.focus({ preventScroll: true }), 50);
  };

  return (
    <div className="mc-ambient min-h-[100dvh]">
      <PublicNav current="Proyectos" />
      <main className="mx-auto max-w-[76rem] px-5 pt-32 pb-32 sm:px-8 lg:pt-40">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <h1 className="t-h1 text-fg lg:col-span-6">Proyectos</h1>
          <p className="t-lead lg:col-span-6">Sistemas y sitios que diseñé y desarrollé. Elegí uno para verlo de frente.</p>
        </div>

        <aside className="mt-8 flex items-start gap-2.5 rounded-[var(--r-md)] border border-dashed border-hairline-strong px-4 py-3 text-[0.875rem] text-fg-2">
          <Icon name="info" size={18} className="mt-0.5 shrink-0 text-brand-ink" />
          <p>
            Nota del laboratorio: las pantallas muestran el espacio reservado para las capturas reales, que se incorporan al final del desarrollo. La galería completa corresponde al Bloque 3.
          </p>
        </aside>

        <LayoutGroup>
          <ul className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2">
            {sorted.map((p) => (
              <ProjectTile
                key={p.id}
                project={p}
                hidden={selected === p.id}
                onOpen={(el) => {
                  opener.current = el;
                  setSelected(p.id);
                }}
              />
            ))}
          </ul>
          <AnimatePresence>{project && <ProjectDetail key={project.id} project={project} onClose={close} />}</AnimatePresence>
        </LayoutGroup>
      </main>
    </div>
  );
}
