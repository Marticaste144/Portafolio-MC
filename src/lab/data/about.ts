/**
 * Formación, tecnologías e idiomas.
 *
 * Las tecnologías salen de una auditoría en modo lectura de los repositorios
 * locales (dependencias directas, archivos de configuración, migraciones,
 * pruebas e infraestructura). Solo figura lo que se usa en al menos un
 * proyecto real; las dependencias transitivas no cuentan.
 */

/** En este orden, siempre. */
export const EDUCATION = [
  {
    title: "Ingeniería en Sistemas de Información",
    status: "Estudiante avanzada",
    place: "Universidad Tecnológica Nacional · Facultad Regional La Plata",
  },
  {
    title: "Técnica en Programación",
    status: "",
    place: "",
  },
] as const;

export interface TechGroup {
  id: string;
  title: string;
  items: string[];
}

export const TECH: TechGroup[] = [
  { id: "lenguajes", title: "Lenguajes", items: ["TypeScript", "JavaScript", "C#", "SQL", "HTML", "CSS"] },
  { id: "frontend", title: "Interfaces", items: ["React", "Next.js", "Vite", "React Router", "Tailwind CSS", "Framer Motion"] },
  { id: "backend", title: "Servidor", items: ["Node.js", "Express", "ASP.NET Core"] },
  { id: "datos", title: "Datos", items: ["PostgreSQL", "Supabase", "Prisma", "Entity Framework Core"] },
  { id: "integraciones", title: "Pagos e integraciones", items: ["Mercado Pago API", "Resend", "Web Push", "WhatsApp Cloud API"] },
  { id: "seguridad", title: "Acceso y seguridad", items: ["Supabase Auth", "Row Level Security", "JWT", "bcrypt"] },
  { id: "calidad", title: "Pruebas", items: ["Playwright", "Vitest"] },
  { id: "infra", title: "Publicación y equipo", items: ["Vercel", "Docker", "GitHub Actions", "Git", "GitHub"] },
  { id: "producto", title: "Producto", items: ["PWA instalables", "Sistemas de diseño propios", "Diseño de interfaces"] },
];

export const LANGUAGES = [
  { name: "Español", level: "nativo" },
  { name: "Inglés", level: "intermedio" },
  { name: "Italiano", level: "A1 completado" },
] as const;
