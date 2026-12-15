/**
 * Formación, áreas de conocimiento, tecnologías e idiomas.
 *
 * Las tecnologías salen de una auditoría en modo lectura de los repositorios
 * locales (dependencias directas, archivos de configuración, migraciones,
 * pruebas e infraestructura). Solo figura lo que se usa en al menos un
 * proyecto real; las dependencias transitivas no cuentan. Lo que todavía no
 * está verificado queda documentado en docs/rediseno/tecnologias-pendientes.md
 * y no se muestra.
 */

/** En este orden, siempre. */
export const EDUCATION = [
  {
    title: "Ingeniería en Sistemas de Información",
    status: "Estudiante avanzada",
    place: "Universidad Tecnológica Nacional · Facultad Regional La Plata.",
  },
  {
    title: "Técnica en Programación",
    status: "",
    place: "",
  },
] as const;

export type AreaIcon = "design" | "code" | "shield" | "plug" | "gauge";

/** Áreas de conocimiento: lo que entiende un cliente sin saber de tecnología. */
export const AREAS: { id: string; icon: AreaIcon; title: string; text: string }[] = [
  { id: "diseno", icon: "design", title: "Diseño y experiencia de usuario", text: "Interfaces intuitivas y visualmente cuidadas." },
  { id: "desarrollo", icon: "code", title: "Desarrollo de software", text: "Páginas web, aplicaciones y sistemas de gestión." },
  { id: "datos", icon: "shield", title: "Datos y seguridad", text: "Organización y protección de la información." },
  { id: "integraciones", icon: "plug", title: "Integraciones y automatización", text: "Conexión de herramientas y optimización de procesos." },
  { id: "infra", icon: "gauge", title: "Infraestructura y calidad", text: "Publicación, rendimiento y pruebas de software." },
];

export interface TechGroup {
  id: string;
  title: string;
  items: string[];
}

/** Perfil técnico completo (desplegable): lo que busca quien recluta. */
export const TECH: TechGroup[] = [
  { id: "lenguajes", title: "Lenguajes", items: ["TypeScript", "JavaScript", "C#", "SQL", "HTML", "CSS"] },
  { id: "frontend", title: "Frontend", items: ["React", "Next.js", "Vite", "React Router", "Tailwind CSS", "Framer Motion"] },
  { id: "backend", title: "Backend", items: ["Node.js", "Express", "ASP.NET Core"] },
  { id: "datos", title: "Bases de datos", items: ["PostgreSQL", "Supabase", "Prisma", "Entity Framework Core"] },
  { id: "seguridad", title: "Autenticación y seguridad", items: ["Supabase Auth", "Row Level Security", "JWT", "bcrypt"] },
  { id: "integraciones", title: "Integraciones", items: ["Mercado Pago API", "WhatsApp Cloud API", "Resend", "Web Push"] },
  { id: "infra", title: "Infraestructura y despliegue", items: ["Vercel", "Docker", "GitHub Actions", "Git", "GitHub"] },
  { id: "calidad", title: "Pruebas y calidad", items: ["Playwright", "Vitest"] },
  { id: "producto", title: "Diseño y producto digital", items: ["Diseño de interfaces", "Sistemas de diseño propios", "PWA instalables"] },
];

export const LANGUAGES = [
  { name: "Español", level: "Nativo" },
  { name: "Inglés", level: "Intermedio" },
  { name: "Italiano", level: "Básico" },
] as const;
