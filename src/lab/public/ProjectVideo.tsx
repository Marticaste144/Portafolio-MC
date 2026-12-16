import { useEffect, useRef, useState } from "react";
import type { PortfolioProject } from "../data/portfolio";
import { Icon } from "../ui/Icon";

/** Solo se monta tras una acción explícita; existe un único video por vez. */
export function ProjectVideo({ project, format, onClose }: {
  project: PortfolioProject;
  format: "escritorio" | "movil";
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const video = project.videos?.[format];

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    // React StrictMode vuelve a ejecutar el efecto en desarrollo. Reanudar
    // aquí conserva la intención del clic que abrió el único reproductor.
    void videoRef.current?.play().catch(() => { /* Los controles permiten iniciar manualmente. */ });
    const pause = () => videoRef.current?.pause();
    const visibility = () => { if (document.hidden) pause(); };
    const observer = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) pause(); });
    if (videoRef.current) observer.observe(videoRef.current);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", pause);
    window.addEventListener("keydown", onKey, true);
    const element = videoRef.current;
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("keydown", onKey, true);
      if (element) {
        element.pause();
        // Liberar solo después del desmontaje real, no en el ensayo de efectos
        // de StrictMode, donde el mismo nodo sigue conectado al documento.
        queueMicrotask(() => {
          if (element.isConnected) return;
          element.removeAttribute("src");
          element.querySelectorAll("source").forEach((source) => source.removeAttribute("src"));
          element.load();
        });
      }
    };
  }, [onClose]);

  if (!video) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={`Recorrido visual de ${project.name} en ${format}`} className="project-video fixed inset-0 z-[80] flex flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6"
      onKeyDown={(event) => {
        // Los controles nativos del video quedan entre ambos límites de foco.
        if (event.key !== "Tab") return;
        const boundary = event.target as HTMLElement;
        if (event.shiftKey && boundary === closeRef.current) {
          event.preventDefault();
          event.currentTarget.querySelector<HTMLButtonElement>('[data-video-end]')?.focus();
        } else if (!event.shiftKey && boundary.hasAttribute("data-video-end")) {
          event.preventDefault();
          closeRef.current?.focus();
        }
      }}>
      <div className="lightbox-backdrop absolute inset-0" onClick={onClose} aria-hidden />
      <div className="relative flex shrink-0 items-center justify-between gap-4 pb-3">
        <p className="text-[0.9375rem] text-white">{project.name} · {format === "movil" ? "Celular" : "Escritorio"}</p>
        <button ref={closeRef} type="button" className="lightbox-btn press grid size-11 shrink-0 place-items-center rounded-full" onClick={onClose} aria-label="Cerrar recorrido"><Icon name="x" size={20} /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        {failed ? <p role="alert" className="text-center text-white">No se pudo reproducir el recorrido. Podés cerrar esta vista y consultar las capturas del proyecto.</p> :
          <video ref={videoRef} controls autoPlay muted playsInline preload="none" poster={video.poster} onError={(event) => { if (event.target === event.currentTarget) setFailed(true); }} aria-label={`Recorrido visual de ${project.name}`} aria-describedby="video-description"
            className="block h-full max-h-full w-full object-contain" width={format === "movil" ? 456 : 1280} height={format === "movil" ? 988 : 800}>
            <source src={video.webm} type="video/webm" />
            <source src={video.mp4} type="video/mp4" onError={() => setFailed(true)} />
            Tu navegador no permite reproducir este video.
          </video>}
      </div>
      <div className="relative flex shrink-0 flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-3 text-center">
        <p id="video-description" className="text-[0.875rem] text-white/80">Secuencia de capturas del sitio público, sin audio.</p>
        <button type="button" data-video-end onClick={onClose} className="lightbox-btn rounded-full px-4 py-2 text-[0.875rem]">Volver a la ficha</button>
      </div>
    </div>
  );
}
