import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { similarLabel, similarMessage, waLink } from "../data/contact";
import { fixtureProjects } from "../data/fixtures";
import { PROJECTS, publicProjects, STATUS_LABEL, visibleImages, type PortfolioProject, type ProjectImage, type SolutionKind } from "../data/portfolio";
import { dur, ease, reveal, spring } from "../motion";
import { href, useRoute } from "../router";
import { Button, ButtonLink, Segmented } from "../ui/Controls";
import { Badge } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { Laptop, Phone } from "./Devices";
import { Lightbox } from "./Lightbox";
import { ProjectVideo } from "./ProjectVideo";

/** Ángulo de la galería: leve, para que se lea como objeto sin deformar las pantallas. */
const TILT = { rotateY: -22, rotateX: 11 };

/** Los filtros aparecen recién cuando ayudan: con varios proyectos de tipos distintos. */
const FILTER_MIN_PROJECTS = 4;

const KIND_LABEL: Record<SolutionKind, string> = { pagina: "Páginas", sistema: "Sistemas", plataforma: "Plataformas" };

/**
 * Parámetros del laboratorio (nunca afectan lo publicado):
 *  - `capturas=revision`: muestra las capturas reales que esperan aprobación.
 *  - `muestra=carrusel`: suma proyectos de prueba para verificar el carrusel.
 */
const useLabParams = () => {
  const { params } = useRoute();
  return { review: params.get("capturas") === "revision", sample: params.get("muestra") === "carrusel" };
};

/**
 * Composición fija para todos los estados: computadora a la izquierda, celular
 * a la derecha, alineado a la base y separado. El celular nunca tapa la
 * pantalla de la computadora, ni en perspectiva ni de frente.
 */
function DeviceGroup({ project, tilt, screen, mobile }: { project: PortfolioProject; tilt: boolean; screen?: ProjectImage; mobile?: ProjectImage }) {
  return (
    <motion.div
      className="absolute inset-0"
      style={{ transformStyle: "preserve-3d" }}
      initial={tilt ? false : TILT}
      animate={tilt ? TILT : { rotateY: 0, rotateX: 0 }}
      transition={spring.stage}
    >
      <div className="absolute bottom-0 left-0 w-[77%]">
        <Laptop src={screen?.src} srcSet={screen?.thumbnail ? `${screen.thumbnail} 480w, ${screen.src} ${screen.width}w` : undefined} sizes={tilt ? "(min-width: 1280px) 270px, (min-width: 768px) 30vw, 60vw" : "(min-width: 1280px) 600px, (min-width: 1024px) 35vw, 65vw"} alt={screen ? screen.alt : `Captura de escritorio de ${project.name}`} />
      </div>
      <motion.div className="absolute right-0 bottom-0 w-[19%]" initial={tilt ? false : { z: 60 }} animate={{ z: tilt ? 60 : 0 }} transition={spring.stage}>
        <Phone src={mobile?.src} srcSet={mobile?.srcSet} alt={mobile?.alt ?? `Captura móvil de ${project.name}`} />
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
 * Tarjeta del carrusel: dispositivos en perspectiva, nombre, tipo de solución
 * y un indicador discreto para abrir el detalle. Sin descripciones largas.
 */
function ProjectCard({
  project,
  hidden,
  screen,
  onOpen,
}: {
  project: PortfolioProject;
  hidden: boolean;
  screen?: ProjectImage;
  onOpen: (el: HTMLButtonElement) => void;
}) {
  return (
    <li className="pj-item group min-w-0">
      <button
        type="button"
        onClick={(e) => onOpen(e.currentTarget)}
        data-project={project.id}
        className="pj-card block w-full rounded-[var(--r-xl)] text-left"
        aria-label={`Ver ${project.name}`}
      >
        <div className="pj-slab slab relative overflow-hidden rounded-[var(--r-xl)] px-[8%] pt-[10%] pb-[8%]">
          <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_0%,var(--ambient-key),transparent)]" aria-hidden />
          <div className="pj-lift">
            <Stage>
              {!hidden && (
                <motion.div layoutId={`devices-${project.id}`} className="absolute inset-0" transition={spring.stage}>
                  <DeviceGroup project={project} tilt screen={screen} mobile={project.images.find((img) => img.kind === "movil" && img.review === "aprobada")} />
                </motion.div>
              )}
            </Stage>
          </div>
        </div>
        <span className="flex items-end justify-between gap-4 px-1 pt-4">
          <span className="min-w-0">
            <span className="t-caption block">{project.typeLabel}</span>
            <span className="t-h3 mt-0.5 line-clamp-2 block text-fg">{project.name}</span>
          </span>
          <span className="pj-open inline-flex shrink-0 items-center gap-1 pb-1 text-[0.875rem] font-medium text-fg-2" aria-hidden>
            <span className="hidden min-[26rem]:inline">Ver detalle</span>
            <Icon name="arrowRight" size={15} />
          </span>
        </span>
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
  const [videoFormat, setVideoFormat] = useState<"escritorio" | "movil" | null>(null);
  const videoTrigger = useRef<HTMLButtonElement | null>(null);
  const zoomRef = useRef<number | null>(null);
  zoomRef.current = zoom ?? (videoFormat ? -1 : null);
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
  const closeVideo = useCallback(() => {
    setVideoFormat(null);
    requestAnimationFrame(() => videoTrigger.current?.focus({ preventScroll: true }));
  }, []);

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
                  <DeviceGroup project={project} tilt={false} screen={images[0]} mobile={images.find((img) => img.kind === "movil")} />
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
                        <img src={img.thumbnail ?? img.src} alt="" width={img.width} height={img.height} loading="lazy" decoding="async" className="h-full w-full object-contain" />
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
            {project.videos && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Recorridos visuales">
              {(["escritorio", "movil"] as const).filter((format) => project.videos?.[format]).map((format) => <button key={format} type="button" className="pd-video-trigger press inline-flex min-h-11 items-center gap-2 text-[0.875rem] font-medium text-brand-ink" onClick={(event) => { videoTrigger.current = event.currentTarget; setVideoFormat(format); }}>
                <Icon name={format === "escritorio" ? "monitor" : "phone"} size={16} />Recorrido {format === "movil" ? "móvil" : "escritorio"}
              </button>)}
            </div>}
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
              {project.logo && <img src={project.logo} alt="" width={36} height={36} loading="lazy" decoding="async" className="mr-2 inline-block size-9 rounded-lg bg-white object-contain align-middle" />}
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
            {project.credits && <p className="mt-1 text-[0.875rem] leading-snug text-fg-2">{project.credits}</p>}

            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tecnologías">
              {project.technologies.map((t) => (
                <li key={t}>
                  <Badge plain>{t}</Badge>
                </li>
              ))}
            </ul>

            <div className="mt-3.5 flex flex-col gap-2.5 min-[26rem]:flex-row min-[26rem]:flex-wrap">
              {project.access.kind === "publico" && (
                <ButtonLink href={project.access.url} external rel="noopener noreferrer" variant="secondary" iconEnd="arrowUpRight">
                  Visitar sitio web
                </ButtonLink>
              )}
              <ButtonLink href={whatsappHref} external rel="noopener noreferrer" icon="whatsapp" data-whatsapp>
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
      {videoFormat && <ProjectVideo project={project} format={videoFormat} onClose={closeVideo} />}
    </motion.div>
  );
}

/** Estado de navegación del carrusel, leído del propio scroll. */
interface TrackState {
  first: number;
  last: number;
  atStart: boolean;
  atEnd: boolean;
  overflow: boolean;
}

function readTrack(track: HTMLElement): TrackState {
  const items = Array.from(track.querySelectorAll<HTMLElement>(".pj-item"));
  const pad = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
  const box = track.getBoundingClientRect();
  const left = box.left + pad - 2;
  const right = box.right - pad + 2;
  let first = -1;
  let last = -1;
  items.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    const visible = Math.min(r.right, right) - Math.max(r.left, left);
    if (visible >= r.width * 0.6) {
      if (first < 0) first = i;
      last = i;
    }
  });
  const max = track.scrollWidth - track.clientWidth;
  return {
    first: Math.max(first, 0),
    last: Math.max(last, 0),
    atStart: track.scrollLeft <= 2,
    atEnd: track.scrollLeft >= max - 2,
    overflow: max > 2,
  };
}

/**
 * Proyectos, integrados en la landing, en un carrusel horizontal: unos tres
 * visibles en escritorio, dos en tableta y uno en el celular, con el siguiente
 * asomando para que se note que hay más. Se recorre con flechas, gestos
 * táctiles, el teclado (flechas, Inicio y Fin) o el scroll horizontal del
 * panel. Nunca avanza solo. El detalle se abre encima y, al cerrarlo, vuelven
 * la posición del carrusel, la de la página y el foco.
 */
export function ProjectsSection() {
  const { review, sample } = useLabParams();
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const [kind, setKind] = useState<"todos" | SolutionKind>("todos");
  const [nav, setNav] = useState<TrackState>({ first: 0, last: 0, atStart: true, atEnd: true, overflow: false });
  const opener = useRef<HTMLButtonElement | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const saved = useRef<{ left: number; y: number } | null>(null);
  const all = publicProjects(sample ? [...PROJECTS, ...fixtureProjects()] : undefined);
  const kinds = [...new Set(all.map((p) => p.kind))];
  const showFilters = all.length >= FILTER_MIN_PROJECTS && kinds.length > 1;
  const list = kind === "todos" ? all : all.filter((p) => p.kind === kind);
  const project = all.find((p) => p.id === selected);

  const sync = useCallback(() => {
    const t = trackRef.current;
    if (t) setNav(readTrack(t));
  }, []);

  useLayoutEffect(() => {
    const t = trackRef.current;
    if (!t) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    };
    sync();
    t.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(onScroll);
    ro.observe(t);
    return () => {
      cancelAnimationFrame(frame);
      t.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, [sync]);

  // Al cambiar el filtro, el carrusel vuelve al principio
  useLayoutEffect(() => {
    const t = trackRef.current;
    if (t) t.scrollLeft = 0;
    sync();
  }, [kind, list.length, sync]);

  const behavior: ScrollBehavior = reduce ? "auto" : "smooth";

  /** Avanza o retrocede una página (los proyectos visibles), alineado a la grilla. */
  const page = (dir: 1 | -1) => {
    const t = trackRef.current;
    if (!t) return;
    const items = t.querySelectorAll<HTMLElement>(".pj-item");
    const visible = Math.max(1, nav.last - nav.first + 1);
    const target = items[Math.min(items.length - 1, Math.max(0, nav.first + dir * visible))];
    if (!target) return;
    const pad = parseFloat(getComputedStyle(t).scrollPaddingInlineStart) || 0;
    t.scrollTo({ left: target.offsetLeft - pad, behavior });
  };

  const onTrackKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const cards = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(".pj-card"));
    const i = cards.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? cards.length - 1 : Math.min(cards.length - 1, Math.max(0, i + (e.key === "ArrowRight" ? 1 : -1)));
    cards[next].focus({ preventScroll: true });
    cards[next].closest("li")?.scrollIntoView({ block: "nearest", inline: "nearest", behavior });
  };

  const close = useCallback(() => {
    setSelected(null);
    const pos = saved.current;
    // Restaura el carrusel, la página y el foco exactamente donde estaban
    window.setTimeout(() => {
      const t = trackRef.current;
      if (pos && t && Math.abs(t.scrollLeft - pos.left) > 1) t.scrollTo({ left: pos.left, behavior: "auto" });
      if (pos && Math.abs(window.scrollY - pos.y) > 1) window.scrollTo({ top: pos.y, behavior: "auto" });
      opener.current?.focus({ preventScroll: true });
    }, 50);
  }, []);

  const total = list.length;
  const range = nav.first === nav.last ? `${nav.first + 1}` : `${nav.first + 1}–${nav.last + 1}`;

  return (
    <section id="proyectos" tabIndex={-1} aria-labelledby="proyectos-titulo" className="outline-none">
      <div className="mx-auto max-w-[76rem] px-5 pt-24 sm:px-8 lg:pt-32">
        <motion.div className="grid gap-5 lg:grid-cols-12 lg:items-end" {...reveal}>
          <div className="lg:col-span-6">
            <h2 id="proyectos-titulo" className="t-h1 text-fg">
              Proyectos
            </h2>
            {sample && (
              <p className="mt-3">
                <Badge tone="info">Laboratorio: incluye {fixtureProjects().length} proyectos de prueba</Badge>
              </p>
            )}
          </div>
          <p className="t-lead lg:col-span-6">Sitios y sistemas para negocios y profesionales. Elegí uno para ver qué resuelve, cómo está hecho y mi participación.</p>
        </motion.div>

        <div className="mt-10 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-4">
          {showFilters ? (
            <Segmented
              label="Filtrar proyectos por tipo"
              value={kind}
              onChange={setKind}
              options={[{ value: "todos", label: "Todos" }, ...kinds.map((k) => ({ value: k, label: KIND_LABEL[k] }))]}
            />
          ) : (
            <span />
          )}
          <div className="pj-controls flex items-center gap-3" hidden={!nav.overflow}>
            <p className="t-caption tabular-nums">
              <span className="sr-only">Mostrando </span>
              {range} de {total}
            </p>
            <button type="button" className="pj-arrow press" onClick={() => page(-1)} disabled={nav.atStart} aria-label="Proyectos anteriores" aria-controls="proyectos-carrusel">
              <Icon name="arrowLeft" size={18} />
            </button>
            <button type="button" className="pj-arrow press" onClick={() => page(1)} disabled={nav.atEnd} aria-label="Más proyectos" aria-controls="proyectos-carrusel">
              <Icon name="arrowRight" size={18} />
            </button>
          </div>
        </div>
      </div>

      <LayoutGroup id="proyectos">
        <div className="pj-viewport mt-8 pb-24 lg:pb-32">
          <motion.div
            ref={trackRef}
            id="proyectos-carrusel"
            layoutScroll
            className="pj-track"
            role="region"
            aria-roledescription="carrusel"
            aria-label="Proyectos"
            onKeyDown={onTrackKey}
          >
            <ul className="pj-list">
            {list.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                hidden={selected === p.id}
                screen={visibleImages(p, review)[0]}
                onOpen={(el) => {
                  opener.current = el;
                  saved.current = { left: trackRef.current?.scrollLeft ?? 0, y: window.scrollY };
                  setSelected(p.id);
                }}
              />
            ))}
            </ul>
          </motion.div>
        </div>
        <AnimatePresence>{project && <ProjectDetail key={project.id} project={project} review={review} onClose={close} />}</AnimatePresence>
      </LayoutGroup>
    </section>
  );
}
