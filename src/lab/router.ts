import { useEffect, useState } from "react";

/**
 * Rutas de la nueva versión. La landing es una sola página continua: sus
 * secciones se recorren con scroll interno, no con vistas separadas. El resto
 * (cotizador, administración, PDF, sistema) son experiencias independientes.
 */
export const VIEWS = [
  { id: "inicio", label: "Landing pública", description: "La página completa: presentación, servicios, proyectos, sobre mí, formación, tecnologías y contacto." },
  { id: "cotizador", label: "Cotizador", description: "Configurador guiado por pasos, con selección múltiple y edición desde el resumen. Guarda la solicitud donde el envío está habilitado (local: npm run local:up)." },
  { id: "admin", label: "Administración", description: "Referencia de diseño del dashboard con datos demostrativos. La versión con sesión real es la ruta privada." },
  { id: "acceso", label: "Acceso", description: "Inicio de sesión, recuperación y nueva contraseña de la administración (Bloque 5)." },
  { id: "privado", label: "Ruta privada", description: "Administración con sesión real: valida la sesión y el permiso contra la base y muestra las solicitudes guardadas." },
  { id: "pdf", label: "Presupuesto PDF", description: "Referencia de cómo se traslada la identidad MC a un documento comercial." },
  { id: "sistema", label: "Sistema de diseño", description: "Tokens, tipografía, cristal, movimiento y todos los componentes con sus estados." },
  { id: "indice", label: "Índice", description: "Listado de vistas de la nueva versión." },
] as const;

export type ViewId = (typeof VIEWS)[number]["id"];

/** Secciones de la landing, en orden de recorrido. */
export const SECTIONS = [
  { id: "servicios", label: "Servicios" },
  { id: "proyectos", label: "Proyectos" },
  { id: "sobre-mi", label: "Sobre mí" },
  { id: "contacto", label: "Contacto" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export interface Route {
  view: ViewId;
  params: URLSearchParams;
  anchor?: string;
}

/** Direcciones anteriores que ahora son secciones de la landing. */
const ALIASES: Record<string, { view: ViewId; anchor?: string }> = {
  "": { view: "inicio" },
  portada: { view: "inicio" },
  proyectos: { view: "inicio", anchor: "proyectos" },
};

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#\/lab\/?/, "");
  const [beforeAnchor, anchor] = raw.split("#");
  const [path, query = ""] = beforeAnchor.split("?");
  const id = path.split("/")[0];
  const params = new URLSearchParams(query);
  const alias = ALIASES[id];
  if (alias) return { view: alias.view, params, anchor: anchor || alias.anchor };
  const known = VIEWS.some((v) => v.id === id);
  return { view: known ? (id as ViewId) : "inicio", params, anchor };
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

export const href = (view: ViewId, params?: Record<string, string>) => {
  const q = params ? `?${new URLSearchParams(params)}` : "";
  return view === "inicio" ? `#/lab${q}` : `#/lab/${view}${q}`;
};

export const sectionHref = (id: string) => `#/lab#${id}`;

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Parámetros actuales de la landing (por ejemplo, el modo de revisión), para no perderlos al navegar. */
const landingQuery = () => window.location.hash.match(/^#\/lab\/?(\?[^#]*)?/)?.[1] ?? "";

/**
 * Lleva a una sección de la landing sin cambiar de vista: scroll suave (o
 * inmediato con movimiento reducido), dirección actualizada sin sumar entradas
 * al historial y foco en la sección para quien navega con teclado.
 */
export function goToSection(id: string, opts: { smooth?: boolean; focus?: boolean } = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  const smooth = opts.smooth ?? !reduced();
  el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  const q = landingQuery();
  const next = id === "inicio" ? `#/lab${q}` : `#/lab${q}#${id}`;
  if (window.location.hash !== next) history.replaceState(null, "", next);
  if (opts.focus) el.focus({ preventScroll: true });
}

/** Vuelve al comienzo de la landing. */
export function goToTop() {
  window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
  const next = `#/lab${landingQuery()}`;
  if (window.location.hash !== next) history.replaceState(null, "", next);
}
