import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import type { ProjectImage } from "../data/portfolio";
import { dur, ease } from "../motion";
import { Icon } from "../ui/Icon";

/**
 * Ampliación de capturas. Diálogo modal con foco contenido, Escape para
 * cerrar y flechas para recorrer. La imagen se muestra entera (sin recortes),
 * con su proporción real, y el texto alternativo también se lee como pie.
 * El foco vuelve al disparador lo maneja quien la abre.
 */
export function Lightbox({
  images,
  index,
  title,
  onIndex,
  onClose,
}: {
  images: ProjectImage[];
  index: number | null;
  title: string;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = index !== null;
  const img = open ? images[index] : null;
  const many = images.length > 1;

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (many && e.key === "ArrowRight") {
        onIndex((index + 1) % images.length);
      } else if (many && e.key === "ArrowLeft") {
        onIndex((index - 1 + images.length) % images.length);
      } else if (e.key === "Tab" && ref.current) {
        const f = Array.from(ref.current.querySelectorAll<HTMLElement>("button"));
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    // En captura: el detalle del proyecto no debe recibir el mismo Escape
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [index, many, images.length, onIndex, onClose]);

  return (
    <AnimatePresence>
      {img && index !== null && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={`Captura de ${title}`}
          className="fixed inset-0 z-[80] flex flex-col"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: dur.fast } }}
          transition={{ duration: dur.base }}
        >
          <div className="lightbox-backdrop absolute inset-0" onClick={onClose} aria-hidden />

          <div className="relative z-[1] flex shrink-0 items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 sm:px-6">
            <p className="tnum text-[0.875rem] font-medium text-white/80" aria-live="polite">
              {index + 1} de {images.length}
            </p>
            <button ref={closeRef} type="button" onClick={onClose} className="lightbox-btn press grid size-11 place-items-center rounded-full" aria-label="Cerrar ampliación">
              <Icon name="x" size={20} />
            </button>
          </div>

          <div className="pointer-events-none relative z-[1] flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16">
            <motion.figure
              key={img.src}
              className="pointer-events-auto flex max-h-full min-h-0 max-w-full flex-col items-center gap-3"
              initial={{ opacity: 0, scale: reduce ? 1 : 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: dur.base, ease: ease.out }}
            >
              <img
                src={img.src}
                srcSet={img.srcSet}
                sizes={img.kind === "movil" ? "(min-width: 640px) 457px, calc(100vw - 2rem)" : undefined}
                alt={img.alt}
                width={img.width}
                height={img.height}
                decoding="async"
                className="block min-h-0 max-h-[calc(100dvh-9.5rem)] w-auto max-w-full rounded-[var(--r-sm)] object-contain shadow-[0_24px_60px_-20px_rgb(0_0_0/0.6)]"
              />
              <figcaption className="max-w-[60ch] shrink-0 text-center text-[0.9375rem] text-white/85">{img.alt}</figcaption>
            </motion.figure>
          </div>

          {many && (
            <div className="relative z-[1] flex shrink-0 justify-center gap-3 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-1/2 sm:-translate-y-1/2 sm:justify-between sm:p-0 sm:px-3">
              <button type="button" onClick={() => onIndex((index - 1 + images.length) % images.length)} className="lightbox-btn press pointer-events-auto grid size-11 place-items-center rounded-full" aria-label="Captura anterior">
                <Icon name="chevronLeft" size={22} />
              </button>
              <button type="button" onClick={() => onIndex((index + 1) % images.length)} className="lightbox-btn press pointer-events-auto grid size-11 place-items-center rounded-full" aria-label="Captura siguiente">
                <Icon name="chevronRight" size={22} />
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
