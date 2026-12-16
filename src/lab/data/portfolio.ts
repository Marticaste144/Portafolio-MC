import { approvedGallery } from "./approved-gallery.ts";

/**
 * Proyectos del portafolio: modelo tipado y centralizado.
 *
 * Preparado para que en el futuro lo cargue un administrador (Bloque 5): cada
 * campo es un dato plano, serializable y con un único significado. Por ahora
 * vive en el código y no se persiste en ningún lado.
 *
 * Reglas de contenido (no negociables):
 *  - Nada inventado. Lo que no está verificado queda vacío o como `null`.
 *  - Solo se muestran los proyectos con `visibility: "publico"`. Los
 *    borradores tienen información verificada en sus repositorios, pero
 *    necesitan autorización expresa antes de publicarse.
 *  - Nunca pantallas con datos personales, pacientes, importes reales ni
 *    accesos administrativos sensibles. Cada captura declara su revisión.
 */

/** Cómo se nombra la solución en los textos («una página», «un sistema», «una plataforma»). */
export type SolutionKind = "pagina" | "sistema" | "plataforma";

export type ProjectStatus = "produccion" | "desarrollo" | "prototipo" | "demo" | "pausado";

export type Visibility = "publico" | "borrador" | "privado";

/** Acceso al sitio: nunca un enlace sin confirmar. */
export type ProjectAccess =
  | { kind: "publico"; url: string }
  /** Sistema interno: solo lo usan cuentas del negocio */
  | { kind: "privado"; note: string }
  /** Existe un sitio, pero el enlace todavía no se confirmó para publicarlo */
  | { kind: "pendiente"; note: string };

export interface ProjectImage {
  src: string;
  thumbnail?: string;
  srcSet?: string;
  alt: string;
  width: number;
  height: number;
  kind: "escritorio" | "movil" | "detalle";
  /**
   * Estado de revisión de la captura.
   *  - "aprobada": se muestra siempre.
   *  - "revision": real y sin datos sensibles, pero falta la aprobación para
   *    la nueva versión. Solo se ve con el modo de revisión del laboratorio.
   *  - "excluida": tiene datos que no se publican (importes, nombres, etc.).
   */
  review: "aprobada" | "revision" | "excluida";
}

export interface PortfolioProject {
  id: string;
  slug: string;
  name: string;
  /** Rubro del cliente, en lenguaje simple */
  rubro: string;
  kind: SolutionKind;
  /** Etiqueta de tipo para la galería (por ejemplo, «Sistema de gestión») */
  typeLabel: string;
  shortDescription: string;
  longDescription: string;
  /** Qué hice yo, en una oración */
  role: string;
  credits?: string;
  logo?: string;
  videos?: Partial<Record<"escritorio" | "movil", { mp4: string; webm: string; poster: string }>>;
  /** Necesidad del negocio: el problema real que había que resolver */
  need: string;
  /** Qué se construyó para resolverlo */
  solution: string;
  /** Lo que el sistema permite hacer, verificado en el código o la documentación */
  features: string[];
  technologies: string[];
  year: string;
  status: ProjectStatus;
  access: ProjectAccess;
  images: ProjectImage[];
  order: number;
  featured: boolean;
  visibility: Visibility;
}

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  produccion: "En producción",
  desarrollo: "En desarrollo",
  prototipo: "Prototipo navegable",
  demo: "Demo comercial",
  pausado: "Pausado",
};

const shot = (dir: string, file: string, alt: string, review: ProjectImage["review"], width = 1918, height = 1000): ProjectImage => ({
  src: `/projects/${dir}/${file}`,
  alt,
  width,
  height,
  kind: "escritorio",
  review,
});

const existingProjects: PortfolioProject[] = [
  {
    id: "clinica-veterinaria-la-plata",
    slug: "clinica-veterinaria-la-plata",
    name: "Clínica Veterinaria La Plata",
    rubro: "Veterinaria",
    kind: "sistema",
    typeLabel: "Sitio y sistema de gestión",
    shortDescription: "Sitio institucional con turnos y pet shop, más paneles para clientes, recepción, veterinarios y administración.",
    longDescription:
      "Prototipo navegable con datos simulados: sitio público con servicios, turnos y pet shop, y paneles internos para cada rol. Los clientes siguen las fichas de sus mascotas (peso, vacunas e historia clínica) y el equipo veterinario carga cada consulta.",
    role: "Diseño del sistema visual, arquitectura de componentes y desarrollo del prototipo.",
    need: "Mostrar cómo se vería un sistema que una la atención al público con el trabajo interno de la clínica.",
    solution: "Un prototipo completo, navegable de punta a punta, para validar el recorrido de cada rol antes de construirlo.",
    features: [
      "Reserva de turnos y catálogo de servicios",
      "Pet shop con filtros y carrito",
      "Fichas de mascotas con vacunas e historia clínica",
      "Agenda y carga de consultas para veterinarios",
    ],
    technologies: ["React", "TypeScript", "Vite", "React Router"],
    year: "2026",
    status: "prototipo",
    access: { kind: "privado", note: "Prototipo con datos simulados: se presenta en reuniones, no tiene un sitio público." },
    images: [
      shot("veterinaria", "01-inicio.png", "Inicio del sitio de la clínica veterinaria", "revision", 1912, 997),
      shot("veterinaria", "02-servicios.png", "Catálogo de servicios con precio y duración", "revision", 1918, 1006),
      shot("veterinaria", "03-pet-shop.png", "Pet shop con filtros y carrito", "revision", 1909, 996),
      shot("veterinaria", "05-dashboard-cliente.png", "Panel del cliente con turnos y pedidos", "revision", 1918, 994),
      shot("veterinaria", "07-ficha-mascota.png", "Ficha de una mascota con datos simulados", "revision", 1917, 999),
    ],
    order: 2,
    featured: false,
    visibility: "publico",
  },

  /* ------- Borradores: verificados en sus repositorios, sin autorización para publicar ------- */
  {
    id: "nucleo-experiencia-pilates",
    slug: "nucleo-experiencia-pilates",
    name: "Núcleo Experiencia Pilates",
    rubro: "Pilates",
    kind: "sistema",
    typeLabel: "Sistema de gestión y app",
    shortDescription: "Sistema de gestión y app de alumnos: clases, salones, cuotas, licencias, becas y vacantes.",
    longDescription: "",
    role: "",
    need: "",
    solution: "",
    features: ["Clases habituales y registro de cada clase", "Cuotas automáticas y proporcionales", "Licencias, bajas, becas y vacantes", "App de alumnos instalable"],
    technologies: ["Next.js", "TypeScript", "Supabase", "PWA"],
    year: "2026",
    status: "produccion",
    access: { kind: "pendiente", note: "" },
    images: [],
    order: 10,
    featured: false,
    visibility: "borrador",
  },
  {
    id: "consultorio-callao",
    slug: "consultorio-callao",
    name: "Consultorio Callao",
    rubro: "Consultorios",
    kind: "sistema",
    typeLabel: "Sistema de turnos y facturación",
    shortDescription: "Reservas de consultorios, facturación a profesionales, cobranzas y cuenta corriente.",
    longDescription: "",
    role: "",
    need: "",
    solution: "",
    features: [],
    technologies: ["C#", "ASP.NET Core", "Entity Framework Core", "PostgreSQL", "Docker"],
    year: "2026",
    status: "desarrollo",
    access: { kind: "privado", note: "" },
    images: [],
    order: 14,
    featured: false,
    visibility: "borrador",
  },
];

// La entrega autorizada actualiza sus fichas; conserva IDs ya usados por el
// cotizador, la ficha de Veterinaria y los demás borradores sin publicarlos.
export const PROJECTS: PortfolioProject[] = existingProjects
  .filter((p) => !approvedGallery.some((approved) => approved.id === p.id))
  .concat(approvedGallery);

/** Proyectos visibles en la landing, en su orden editorial. */
export const publicProjects = (list: PortfolioProject[] = PROJECTS) =>
  list.filter((p) => p.visibility === "publico").sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);

/**
 * Capturas que se pueden mostrar. Las «en revisión» solo con el modo de
 * revisión del laboratorio; las excluidas, nunca.
 */
export const visibleImages = (p: PortfolioProject, includeReview: boolean) =>
  p.images.filter((i) => i.review === "aprobada" || (includeReview && i.review === "revision"));

export const findProject = (id: string | null) => PROJECTS.find((p) => p.id === id && p.visibility === "publico") ?? null;
