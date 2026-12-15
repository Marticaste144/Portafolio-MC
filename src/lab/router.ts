import { useEffect, useState } from "react";

export const VIEWS = [
  { id: "portada", label: "Portada", description: "Primera pantalla pública: propuesta de valor, navegación, escena 3D y Liquid Glass." },
  { id: "proyectos", label: "Proyectos", description: "Exhibición con computadora y celular: perspectiva, selección y giro a vista frontal." },
  { id: "cotizador", label: "Cotizador", description: "Configurador guiado por pasos: opciones, progreso, campos y transiciones." },
  { id: "admin", label: "Administración", description: "Dashboard privado con datos demostrativos, tablas y control de importes." },
  { id: "pdf", label: "Presupuesto PDF", description: "Referencia de cómo se traslada la identidad MC a un documento comercial." },
  { id: "sistema", label: "Sistema", description: "Tokens, tipografía, cristal, movimiento y todos los componentes con sus estados." },
] as const;

export type ViewId = (typeof VIEWS)[number]["id"] | "inicio";

export interface Route {
  view: ViewId;
  params: URLSearchParams;
  anchor?: string;
}

function parse(): Route {
  const raw = window.location.hash.replace(/^#\/lab\/?/, "");
  const [beforeAnchor, anchor] = raw.split("#");
  const [path, query = ""] = beforeAnchor.split("?");
  const id = path.split("/")[0];
  const known = VIEWS.some((v) => v.id === id);
  return { view: known ? (id as ViewId) : "inicio", params: new URLSearchParams(query), anchor };
}

export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

/** Desplaza hasta un ancla interna de la vista (respeta movimiento reducido). */
export function scrollToAnchor(anchor?: string) {
  if (!anchor) return;
  const el = document.getElementById(anchor);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

export const href = (view: ViewId, params?: Record<string, string>) => {
  const q = params ? `?${new URLSearchParams(params)}` : "";
  return view === "inicio" ? `#/lab${q}` : `#/lab/${view}${q}`;
};
