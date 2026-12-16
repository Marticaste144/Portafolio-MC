import { proyectosGaleria } from "./gallery-content.ts";
import type { PortfolioProject, ProjectImage } from "./portfolio";

const sections: Record<string, string[]> = {
  "graan-studio": ["Beneficios del estudio", "Profesoras y clases", "Galería del espacio", "Grilla semanal de horarios", "Ubicación y contacto"],
  "cons-pilates": ["Método y clases de Pilates Reformer", "Horarios y profesoras", "Galería del estudio", "Clases desde el celular", "Contacto y primera clase"],
  muv: ["Sedes y disciplinas", "Opciones de gimnasia y pilates", "Beneficios y galería pública", "Inscripción a clases", "Acceso público sin credenciales cargadas"],
  morgana: ["Comparador de resultados capilares", "Cuestionario de cuidado del cabello", "Pasos para agendar una visita", "Carta pública de servicios y precios", "Galería de trabajos"],
  bilancio: ["Agenda y visitas", "Presupuestos personalizados", "Seguimiento de trabajos", "Presupuestos por voz", "Planes de contratación"],
};

const summaries: Record<string, string> = {
  "graan-studio": "Sitio de pilates y yoga con horarios, reservas y portal de alumnas.",
  "cons-pilates": "Identidad web y gestión de clases con un acceso para cada rol del estudio.",
  muv: "Tres sedes, inscripciones, cuotas y asistencia en una misma plataforma.",
  morgana: "Sitio de peluquería con resultados, servicios y una demo de gestión aprobada.",
  bilancio: "Agenda, presupuestos, trabajos y cobros para profesionales de oficios.",
};

/** Adaptación de la entrega de Duet al modelo existente; no importa su UI. */
export const approvedGallery: PortfolioProject[] = proyectosGaleria.map((source, index) => {
  const id = source.id === "muv" ? "muv-gimnasia-postural" : source.id === "morgana" ? "morgana-peluqueria" : source.id;
  const desktop = (src: string, alt: string, thumbnail: string): ProjectImage => ({ src, thumbnail, alt: `${source.titulo}: ${alt}`, width: 1440, height: 900, kind: "escritorio", review: "aprobada" });
  const shared = source.id === "morgana" || source.id === "bilancio";
  return {
    id, slug: id, name: source.titulo,
    rubro: source.categoria.split(" · ")[1],
    kind: source.id === "muv" || source.id === "bilancio" ? "plataforma" : "sistema",
    typeLabel: source.categoria.split(" · ")[0],
    shortDescription: summaries[source.id], longDescription: source.solucion,
    need: source.necesidad, solution: source.solucion,
    role: shared ? "Desarrollo en equipo del sitio y del sistema." : source.participacion,
    credits: shared ? source.participacion : undefined,
    features: [...source.permite], technologies: [...source.stack], year: source.anio,
    status: source.id === "morgana" ? "demo" : "produccion",
    access: { kind: "publico", url: source.liveUrl },
    logo: source.logo, videos: source.imagenes.video,
    images: [
      desktop(source.imagenes.laptop, "Inicio del sitio público", source.imagenes.laptop.replace(".webp", "-mini.webp")),
      ...source.imagenes.miniaturas.map((src, i) => desktop(src, sections[source.id][i], source.imagenes.miniaturasChicas[i])),
      ...source.imagenes.movil.map((src, i): ProjectImage => ({
        src, srcSet: source.imagenes.movilHd?.[i] ? `${src} 390w, ${source.imagenes.movilHd[i]} 457w` : undefined,
        alt: `${source.titulo}: vista móvil ${i + 1} del sitio público`,
        width: 390, height: 844, kind: "movil", review: "aprobada",
      })),
    ],
    order: index + 3, featured: source.id === "muv", visibility: "publico",
  };
});
