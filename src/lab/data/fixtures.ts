import type { PortfolioProject, SolutionKind } from "./portfolio";

/**
 * Proyectos de prueba para el carrusel. Solo existen para verificar el
 * comportamiento con muchos elementos (pruebas visuales y el laboratorio con
 * `?muestra=carrusel`). No son trabajos reales, no tienen capturas y nunca
 * forman parte de PROJECTS: no se pueden publicar por accidente.
 */
const KINDS: { kind: SolutionKind; typeLabel: string }[] = [
  { kind: "pagina", typeLabel: "Página web" },
  { kind: "sistema", typeLabel: "Sistema de gestión" },
  { kind: "plataforma", typeLabel: "Plataforma web" },
];

export const FIXTURE_COUNT = 8;

export function fixtureProjects(count = FIXTURE_COUNT): PortfolioProject[] {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const { kind, typeLabel } = KINDS[i % KINDS.length];
    return {
      id: `prueba-${n}`,
      slug: `prueba-${n}`,
      name: `Proyecto de prueba ${n}`,
      rubro: "Datos de prueba",
      kind,
      typeLabel,
      shortDescription: "Elemento ficticio para probar el carrusel.",
      longDescription: "",
      role: "",
      need: "Elemento ficticio: solo existe para probar el carrusel con muchos proyectos.",
      solution: "",
      features: [],
      technologies: [],
      year: "2026",
      status: "demo",
      access: { kind: "pendiente", note: "Proyecto de prueba: no corresponde a un trabajo real." },
      images: [],
      order: 100 + n,
      featured: false,
      visibility: "publico",
    };
  });
}
