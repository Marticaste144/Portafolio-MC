import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { similarLabel, similarMessage, waLink } from "../data/contact";
import { publicProjects, STATUS_LABEL, visibleImages, type PortfolioProject, type ProjectImage, type SolutionKind } from "../data/portfolio";
import { dur, ease, reveal, spring } from "../motion";
import { href, useRoute } from "../router";
import { Button, ButtonLink, Segmented } from "../ui/Controls";
import { Badge } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { Laptop, Phone } from "./Devices";
import { Lightbox } from "./Lightbox";

/** Ángulo de la galería: leve, para que se lea como objeto sin deformar las pantallas. */
const TILT = { rotateY: -22, rotateX: 11 };

/** Los filtros aparecen recién cuando ayudan: con varios proyectos de tipos distintos. */
const FILTER_MIN_PROJECTS = 4;

const KIND_LABEL: Record<SolutionKind, string> = { pagina: "Páginas", sistema: "Sistemas", plataforma: "Plataformas" };

/** Modo de revisión del laboratorio: muestra las capturas reales que esperan aprobación. */
const useReviewCaptures = () => useRoute().params.get("capturas") === "revision";

/**
 * Composición fija para todos los estados: computadora a la izquierda, celular
 * a la derecha, alineado a la base y separado. El celular nunca tapa la
 * pantalla de la computadora, ni en perspectiva ni de frente.
 */
function DeviceGroup({ project, tilt, screen }: { project: PortfolioProject; tilt: boolean; screen?: ProjectImage }) {
  return (
    <motion.div
      className="absolute inset-0"
      style={{ transformStyle: "preserve-3d" }}
      initial={tilt ? false : TILT}
      animate={tilt ? TILT : { rotateY: 0, rotateX: 0 }}
      transition={spring.stage}
    >
      <div className="absolute bottom-0 left-0 w-[77%]">
        <Laptop src={screen?.src} alt={screen ? screen.alt : `Captura de escritorio de ${project.name}`} />
      </div>
      <motion.div className="absolute right-0 bottom-0 w-[19%]" initial={tilt ? false : { z: 60 }} animate={{ z: tilt ? 60 : 0 }} transition={spring.stage}>
        <Phone alt={`Captura móvil de ${project.name}`} />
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

/**
 * Tarjeta de proyecto. `wide`: el destacado (y un único proyecto restante)
 * ocupan el ancho completo con el texto al costado; el resto va en dos columnas.
 */
function ProjectTile({
  project,
  hidden,
  wide,
  mirrored,
  screen,
  onOpen,
}: {
  project: PortfolioProject;
  hidden: boolean;
  wide: boolean;
  mirrored: boolean;
  screen?: ProjectImage;
  onOpen: (el: HTMLButtonElement) => void;
}) {
  return (
    <li className={`group min-w-0 ${wide ? "md:col-span-2" : ""}`}>
      <button
        type="button"
        onClick={(e) => onOpen(e.currentTarget)}
        data-project={project.id}
        className={`block w-full rounded-[var(--r-xl)] text-left ${wide ? "lg:grid lg:grid-cols-12 lg:items-center lg:gap-10" : ""}`}
        aria-label={`Ver ${project.name}`}
      >
        <div
          className={`slab relative overflow-hidden rounded-[var(--r-xl)] px-[7%] pt-[9%] pb-[7%] transition-[box-shadow,transform] duration-300 ease-[var(--ease-out)] group-hover:shadow-[var(--elev-3)] group-active:scale-[0.99] ${
            wide ? `lg:col-span-8 lg:px-[5%] lg:pt-[6%] lg:pb-[5%] ${mirrored ? "lg:order-2" : ""}` : ""
          }`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_0%,var(--ambient-key),transparent)]" aria-hidden />
          <div className="transition-transform duration-500 ease-[var(--ease-out)] group-hover:-translate-y-1.5">
            <Stage>
              {!hidden && (
                <motion.div layoutId={`devices-${project.id}`} className="absolute inset-0" transition={spring.stage}>
                  <DeviceGroup project={project} tilt screen={screen} />
                </motion.div>
              )}
            </Stage>
          </div>
        </div>
        <div className={`flex items-start justify-between gap-4 px-1 pt-5 ${wide ? "lg:col-span-4 lg:block lg:px-0 lg:pt-0" : ""}`}>
          <div className="min-w-0">
            <span className="t-caption block">
              {project.typeLabel} · {project.year}
            </span>
            <span className={`block text-fg ${wide ? "t-h2 mt-1.5" : "t-h3 mt-1"}`}>{project.name}</span>
            <span className={`t-body mt-2 max-w-[44ch] ${wide ? "block" : "hidden sm:block"}`}>{project.shortDescription}</span>
            <span className="mt-3 inline-flex">
              <Badge plain>{STATUS_LABEL[project.status]}</Badge>
            </span>
          </div>
          <span className={`glass glass--quiet grid size-11 shrink-0 place-items-center rounded-full text-fg transition-transform duration-200 group-hover:translate-x-0.5 ${wide ? "lg:mt-6" : ""}`} aria-hidden>
            <Icon name="arrowRight" size={18} className="relative z-[2]" />
          </span>
        </div>
      </button>
    </li>
  );
}

/** Cómo se accede al proyecto: nunca un botón deshabilitado sin explicación ni un enlace inventado. */
function AccessNote({ project }: { project: PortfolioProject }) {
  if (project.access.kind === "publico") return null;
  const icon = project.access.kind === "privado" ? "eyeOff" : "clock";
  return (
    <p className="mt-2.5 flex items-start gap-2 text-[0.875rem] leading-snug text-fg-3">
      <Icon name={icon} size={16} className="mt-[2px] shrink-0" />
      {project.access.note}
    </p>
  );
}

function ProjectDetail({ project, review, onClose }: { project: PortfolioProject; review: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [zoom, setZoom] = useState<number | null>(null);
  const zoomRef = useRef<number | null>(null);
  zoomRef.current = zoom;
  const images = visibleImages(project, review);
  const shown = images.slice(0, 5);
  const fade = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, transition: { duration: dur.fast } },
    transition: { duration: dur.slow, ease: ease.out, delay },
  });

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      // Con una captura ampliada, el teclado es de la ampliación
      if (zoomRef.current !== null) return;
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const f = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(
        (el) => el.offsetParent !== null,
      );
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === titleRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    // Bloquea el scroll de la landing sin perder la posición (el canal estable evita saltos)
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const closeZoom = useCallback(() => {
    const i = zoomRef.current;
    setZoom(null);
    // El foco vuelve a la miniatura que abrió la ampliación (o a «+N» si quedó fuera)
    requestAnimationFrame(() => (thumbRefs.current[Math.min(i ?? 0, shown.length - 1)] ?? titleRef.current)?.focus({ preventScroll: true }));
  }, [shown.length]);

  const whatsappHref = waLink(similarMessage(project));

  return (
    <motion.div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="detalle-titulo" className="project-detail fixed inset-0 z-[60] overflow-y-auto overscroll-contain">
      {/* Solo el fondo hace fundido: los dispositivos viajan opacos hasta su lugar */}
      <motion.div
        className="mc-ambient fixed inset-0"
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: dur.slow, delay: 0.15 } }}
        transition={{ duration: dur.base }}
      />
      <div className="pd-frame relative mx-auto flex max-w-[84rem] flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
        <motion.div className="shrink-0 pt-0.5 pb-2.5" {...fade(0.2)}>
          <Button variant="glass" size="sm" icon="arrowLeft" onClick={onClose}>
            Volver a proyectos
          </Button>
        </motion.div>

        <div className="pd-body">
          <div className="pd-media">
          <div className="pd-stage-box">
            <div className="pd-stage">
              <Stage>
                <motion.div layoutId={`devices-${project.id}`} className="absolute inset-0" transition={spring.stage}>
                  <DeviceGroup project={project} tilt={false} screen={images[0]} />
                </motion.div>
              </Stage>
            </div>
          </div>

          {/* Capturas adicionales: se amplían; sin capturas aprobadas, espacios reservados */}
          <motion.div className="pd-thumbs" {...fade(0.45)}>
            {images.length > 0 ? (
              <ul className="grid grid-cols-5 gap-2 sm:gap-3" aria-label={`Capturas de ${project.name}`}>
                {shown.map((img, i) => {
                  const extra = i === shown.length - 1 ? images.length - shown.length : 0;
                  return (
                    <li key={img.src}>
                      <button
                        ref={(el) => {
                          thumbRefs.current[i] = el;
                        }}
                        type="button"
                        onClick={() => setZoom(i)}
                        className="press group/t relative block aspect-[16/10] w-full overflow-hidden rounded-[var(--r-sm)] bg-surface-2 shadow-[inset_0_0_0_1px_var(--mc-hairline)]"
                        aria-label={`Ampliar captura ${i + 1} de ${images.length}: ${img.alt}`}
                      >
                        <img src={img.src} alt="" width={img.width} height={img.height} loading="lazy" decoding="async" className="h-full w-full object-cover object-top transition-transform duration-300 group-hover/t:scale-[1.03]" />
                        {extra > 0 && (
                          <span className="absolute inset-0 grid place-items-center bg-[rgb(17_18_23/0.62)] text-[0.9375rem] font-semibold text-white" aria-hidden>
                            +{extra}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <ul className="grid grid-cols-5 gap-2 sm:gap-3" aria-label="Capturas pendientes de aprobación">
                {[1, 2, 3, 4, 5].map((n) => (
                  <li key={n} className="relative aspect-[16/10] overflow-hidden rounded-[var(--r-sm)] bg-surface-2 shadow-[inset_0_0_0_1px_var(--mc-hairline)]">
                    <span className="absolute inset-0 grid place-items-center text-fg-3">
                      <Icon name="image" size={16} label={`Captura ${n} pendiente`} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>

          </div>
          <motion.div className="pd-info" initial={{ opacity: 0, x: reduce ? 0 : 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: dur.fast } }} transition={{ duration: dur.slow, ease: ease.out, delay: 0.3 }}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <Badge plain>{STATUS_LABEL[project.status]}</Badge>
              <p className="t-caption">
                {project.typeLabel} · {project.rubro} · {project.year}
              </p>
            </div>
            <h2 id="detalle-titulo" ref={titleRef} tabIndex={-1} className="pd-title mt-2 text-fg outline-none">
              {project.name}
            </h2>

            <dl className="pd-copy mt-2.5 space-y-1.5">
              {project.need && (
                <div>
                  <dt className="inline font-medium text-fg">La necesidad. </dt>
                  <dd className="inline">{project.need}</dd>
                </div>
              )}
              {project.solution && (
                <div>
                  <dt className="inline font-medium text-fg">La solución. </dt>
                  <dd className="inline">{project.solution}</dd>
                </div>
              )}
            </dl>

            {project.features.length > 0 && (
              <>
                <h3 className="t-label mt-3 text-fg-2">Qué permite</h3>
                <ul className="pd-copy mt-1 space-y-0.5">
                  {project.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Icon name="check" size={15} className="mt-[3px] shrink-0 text-brand-ink" />
                      {f}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {project.role && (
              <p className="pd-copy mt-3">
                <span className="font-medium text-fg">Mi participación. </span>
                {project.role}
              </p>
            )}

            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tecnologías">
              {project.technologies.map((t) => (
                <li key={t}>
                  <Badge plain>{t}</Badge>
                </li>
              ))}
            </ul>

            <div className="mt-3.5 flex flex-col gap-2.5 min-[26rem]:flex-row min-[26rem]:flex-wrap">
              {project.access.kind === "publico" && (
                <ButtonLink href={project.access.url} external variant="secondary" iconEnd="arrowUpRight">
                  Visitar sitio web
                </ButtonLink>
              )}
              <ButtonLink href={whatsappHref} external icon="whatsapp" data-whatsapp>
                {similarLabel(project.kind)}
              </ButtonLink>
              <ButtonLink href={href("cotizador", { ref: project.id })} variant="glass">
                Pedir presupuesto
              </ButtonLink>
            </div>
            <AccessNote project={project} />
          </motion.div>
        </div>
      </div>

      <Lightbox images={images} index={zoom} title={project.name} onIndex={setZoom} onClose={closeZoom} />
    </motion.div>
  );
}

/** Proyectos, integrados en la landing: el detalle se abre encima, sin cambiar de página. */
export function ProjectsSection() {
  const review = useReviewCaptures();
  const [selected, setSelected] = useState<string | null>(null);
  const [kind, setKind] = useState<"todos" | SolutionKind>("todos");
  const opener = useRef<HTMLButtonElement | null>(null);
  const all = publicProjects();
  const kinds = [...new Set(all.map((p) => p.kind))];
  const showFilters = all.length >= FILTER_MIN_PROJECTS && kinds.length > 1;
  const list = kind === "todos" ? all : all.filter((p) => p.kind === kind);
  const project = all.find((p) => p.id === selected);

  const close = useCallback(() => {
    setSelected(null);
    // Vuelve el foco a la tarjeta, sin mover la página: la posición queda intacta
    window.setTimeout(() => opener.current?.focus({ preventScroll: true }), 50);
  }, []);

  return (
    <section id="proyectos" tabIndex={-1} aria-labelledby="proyectos-titulo" className="outline-none">
      <div className="mx-auto max-w-[76rem] px-5 py-24 sm:px-8 lg:py-32">
        <motion.div className="grid gap-5 lg:grid-cols-12 lg:items-end" {...reveal}>
          <h2 id="proyectos-titulo" className="t-h1 text-fg lg:col-span-6">
            Proyectos
          </h2>
          <p className="t-lead lg:col-span-6">Sistemas y sitios que diseñé y desarrollé de punta a punta. Elegí uno para ver qué resuelve y cómo está hecho.</p>
        </motion.div>

        {showFilters && (
          <div className="mt-10">
            <Segmented
              label="Filtrar proyectos por tipo"
              value={kind}
              onChange={setKind}
              options={[{ value: "todos", label: "Todos" }, ...kinds.map((k) => ({ value: k, label: KIND_LABEL[k] }))]}
            />
          </div>
        )}

        <LayoutGroup id="proyectos">
          <ul className="mt-12 grid gap-x-8 gap-y-16 md:grid-cols-2">
            {list.map((p, i) => {
              // El primero ocupa todo el ancho; si queda uno solo después, también (en espejo)
              const wide = i === 0 || list.length === 2;
              return (
                <ProjectTile
                  key={p.id}
                  project={p}
                  hidden={selected === p.id}
                  wide={wide}
                  mirrored={wide && i % 2 === 1}
                  screen={visibleImages(p, review)[0]}
                  onOpen={(el) => {
                    opener.current = el;
                    setSelected(p.id);
                  }}
                />
              );
            })}
          </ul>
          <AnimatePresence>{project && <ProjectDetail key={project.id} project={project} review={review} onClose={close} />}</AnimatePresence>
        </LayoutGroup>
      </div>
    </section>
  );
}
