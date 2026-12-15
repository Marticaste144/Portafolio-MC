import { useEffect, useRef } from "react";

/**
 * Sistema de movimiento MC.
 *  - UI (botones, menús, tooltips): < 250 ms, ease-out fuerte.
 *  - Transiciones de vista y cambios de estado grandes: 300–450 ms.
 *  - Escenas de presentación (dispositivos, portada): springs suaves, interrumpibles.
 *  - Nada de animar acciones de teclado repetitivas.
 * Las curvas replican los tokens CSS (--ease-out, --ease-in-out, --ease-drawer).
 */
export const ease = {
  out: [0.23, 1, 0.32, 1] as const,
  inOut: [0.77, 0, 0.175, 1] as const,
  drawer: [0.32, 0.72, 0, 1] as const,
};

export const dur = {
  press: 0.14,
  fast: 0.18,
  base: 0.24,
  slow: 0.42,
  stage: 0.72,
};

export const spring = {
  /** Escenas 3D y selección de proyectos: asienta sin rebote visible */
  stage: { type: "spring", duration: 0.8, bounce: 0.12 } as const,
  /** Elementos que siguen al puntero */
  follow: { stiffness: 120, damping: 20, mass: 0.6 },
  /** Indicadores que se desplazan (selector de tema, pestañas) */
  snap: { type: "spring", duration: 0.38, bounce: 0.18 } as const,
};

/** Entrada editorial: fade + 12px, una sola vez */
export const reveal = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.6, ease: ease.out },
};

/**
 * Revelado escalonado de los ítems de una lista: cada uno entra 50 ms después
 * del anterior, una sola vez. Breve (0,45 s) para no esconder contenido.
 */
export const revealItem = (i: number) => ({
  initial: { opacity: 0, y: 8 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.5 },
  transition: { duration: 0.45, ease: ease.out, delay: Math.min(i, 6) * 0.05 },
});

/**
 * Reflejo especular: escribe --mx/--my (en %) sobre el elemento según el puntero.
 * Solo en dispositivos con hover fino; escribe directamente en el estilo del
 * elemento (no en un ancestro) para no recalcular estilos de todo el árbol.
 */
export function useSpecular<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
        el.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);
  return ref;
}
