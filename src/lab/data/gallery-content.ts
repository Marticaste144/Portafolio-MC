// Datos reales de los 5 proyectos para la galería del rediseño.
// Rutas pensadas para copiar cada carpeta de proyecto a public/proyectos/<id>/.
// Adaptá los nombres de campo a la interfaz que usa tu rama rediseno/bloque-1-identidad.

export interface VideoRecorrido { mp4: string; webm: string; poster: string }

export interface ProyectoGaleria {
  id: string;
  titulo: string;
  etiqueta: string;
  categoria: string;
  anio: string;
  necesidad: string;
  solucion: string;
  permite: readonly string[];
  participacion: string;
  creditos?: string;
  stack: readonly string[];
  liveUrl: string;
  logo: string;
  imagenes: {
    laptop: string;
    telefono: string;
    miniaturas: readonly string[];
    miniaturasChicas: readonly string[];
    movil: readonly string[];
    movilHd?: readonly string[];
    video: { escritorio: VideoRecorrido; movil: VideoRecorrido };
  };
}

export const proyectosGaleria: readonly ProyectoGaleria[] = [
  {
    "id": "graan-studio",
    "titulo": "Graan Studio",
    "etiqueta": "En línea",
    "categoria": "Sitio y sistema de gestión · Pilates y yoga",
    "anio": "2026",
    "necesidad": "Un estudio de pilates y yoga que necesitaba mostrar sus clases, profesoras y horarios en un solo lugar, y ordenar las reservas y las cuotas de sus alumnas.",
    "solucion": "Una web pública con identidad propia y un portal para alumnas donde ven las clases, reservan y siguen su cuota, con un panel interno para el estudio.",
    "permite": [
      "Ver las clases y las profesoras del estudio",
      "Consultar la grilla semanal de horarios",
      "Recorrer la galería del espacio",
      "Pedir una primera clase desde la web",
      "Reservar clases y seguir la cuota desde el portal de alumnas"
    ],
    "participacion": "Diseño y desarrollo del sitio y del sistema.",
    "stack": [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Prisma",
      "PostgreSQL (Supabase)",
      "Notificaciones web push",
      "Vercel"
    ],
    "liveUrl": "https://www.graanstudio.com.ar/",
    "logo": "/proyectos/graan-studio/logo/logograan.webp",
    "imagenes": {
      "laptop": "/proyectos/graan-studio/capturas/principal.webp",
      "telefono": "/proyectos/graan-studio/movil/movil-01.webp",
      "miniaturas": [
        "/proyectos/graan-studio/capturas/seccion-1.webp",
        "/proyectos/graan-studio/capturas/seccion-2.webp",
        "/proyectos/graan-studio/capturas/seccion-3.webp",
        "/proyectos/graan-studio/capturas/seccion-4.webp",
        "/proyectos/graan-studio/capturas/seccion-5.webp"
      ],
      "miniaturasChicas": [
        "/proyectos/graan-studio/capturas/seccion-1-mini.webp",
        "/proyectos/graan-studio/capturas/seccion-2-mini.webp",
        "/proyectos/graan-studio/capturas/seccion-3-mini.webp",
        "/proyectos/graan-studio/capturas/seccion-4-mini.webp",
        "/proyectos/graan-studio/capturas/seccion-5-mini.webp"
      ],
      "movil": [
        "/proyectos/graan-studio/movil/movil-01.webp",
        "/proyectos/graan-studio/movil/movil-02.webp",
        "/proyectos/graan-studio/movil/movil-03.webp",
        "/proyectos/graan-studio/movil/movil-04.webp"
      ],
      "movilHd": [
        "/proyectos/graan-studio/movil/movil-01-hd.webp",
        "/proyectos/graan-studio/movil/movil-02-hd.webp",
        "/proyectos/graan-studio/movil/movil-03-hd.webp",
        "/proyectos/graan-studio/movil/movil-04-hd.webp"
      ],
      "video": {
        "escritorio": {
          "mp4": "/proyectos/graan-studio/video/recorrido-escritorio.mp4",
          "webm": "/proyectos/graan-studio/video/recorrido-escritorio.webm",
          "poster": "/proyectos/graan-studio/video/recorrido-escritorio-poster.webp"
        },
        "movil": {
          "mp4": "/proyectos/graan-studio/video/recorrido-movil.mp4",
          "webm": "/proyectos/graan-studio/video/recorrido-movil.webm",
          "poster": "/proyectos/graan-studio/video/recorrido-movil-poster.webp"
        }
      }
    }
  },
  {
    "id": "cons-pilates",
    "titulo": "ConS Pilates",
    "etiqueta": "En línea",
    "categoria": "Sitio y sistema de gestión · Pilates",
    "anio": "2026",
    "necesidad": "Un estudio de pilates en Villa Elisa que quería una web a su medida y una forma ordenada de manejar clases, profesoras y alumnas.",
    "solucion": "Una landing con el método, las clases y los horarios del estudio, y un sistema interno con accesos separados para la dueña, las profesoras, soporte técnico y las alumnas.",
    "permite": [
      "Conocer el método y las clases de reformer",
      "Ver horarios y profesoras",
      "Recorrer el espacio en la galería",
      "Seguir las clases desde el celular",
      "Entrar al sistema con cuatro tipos de acceso"
    ],
    "participacion": "Diseño y desarrollo del sitio y del sistema.",
    "stack": [
      "Next.js",
      "React",
      "TypeScript",
      "Supabase (PostgreSQL, Auth)",
      "Notificaciones web push",
      "Pruebas con Playwright",
      "Vercel"
    ],
    "liveUrl": "https://www.conspilates.com/",
    "logo": "/proyectos/cons-pilates/logo/logo-cons.webp",
    "imagenes": {
      "laptop": "/proyectos/cons-pilates/capturas/principal.webp",
      "telefono": "/proyectos/cons-pilates/movil/movil-01.webp",
      "miniaturas": [
        "/proyectos/cons-pilates/capturas/seccion-1.webp",
        "/proyectos/cons-pilates/capturas/seccion-2.webp",
        "/proyectos/cons-pilates/capturas/seccion-3.webp",
        "/proyectos/cons-pilates/capturas/seccion-4.webp",
        "/proyectos/cons-pilates/capturas/seccion-5.webp"
      ],
      "miniaturasChicas": [
        "/proyectos/cons-pilates/capturas/seccion-1-mini.webp",
        "/proyectos/cons-pilates/capturas/seccion-2-mini.webp",
        "/proyectos/cons-pilates/capturas/seccion-3-mini.webp",
        "/proyectos/cons-pilates/capturas/seccion-4-mini.webp",
        "/proyectos/cons-pilates/capturas/seccion-5-mini.webp"
      ],
      "movil": [
        "/proyectos/cons-pilates/movil/movil-01.webp",
        "/proyectos/cons-pilates/movil/movil-02.webp",
        "/proyectos/cons-pilates/movil/movil-03.webp",
        "/proyectos/cons-pilates/movil/movil-04.webp"
      ],
      "movilHd": [
        "/proyectos/cons-pilates/movil/movil-01-hd.webp",
        "/proyectos/cons-pilates/movil/movil-02-hd.webp",
        "/proyectos/cons-pilates/movil/movil-03-hd.webp",
        "/proyectos/cons-pilates/movil/movil-04-hd.webp"
      ],
      "video": {
        "escritorio": {
          "mp4": "/proyectos/cons-pilates/video/recorrido-escritorio.mp4",
          "webm": "/proyectos/cons-pilates/video/recorrido-escritorio.webm",
          "poster": "/proyectos/cons-pilates/video/recorrido-escritorio-poster.webp"
        },
        "movil": {
          "mp4": "/proyectos/cons-pilates/video/recorrido-movil.mp4",
          "webm": "/proyectos/cons-pilates/video/recorrido-movil.webm",
          "poster": "/proyectos/cons-pilates/video/recorrido-movil-poster.webp"
        }
      }
    }
  },
  {
    "id": "muv",
    "titulo": "MUV Gimnasia Postural",
    "etiqueta": "En producción",
    "categoria": "Plataforma web · 3 sedes",
    "anio": "2025–2026",
    "necesidad": "Un centro con tres sedes (fitness, postural y pilates) que manejaba inscripciones, cuotas y asistencia a mano.",
    "solucion": "Una plataforma con web pública y sistema propio para admin, profesores y alumnos: inscripciones, cuotas con Mercado Pago, asistencia y avisos por correo.",
    "permite": [
      "Elegir disciplina y sede desde la web",
      "Inscribirse a clases y pagar la cuota con Mercado Pago",
      "Recibir avisos por correo (lugar liberado, cuota por vencer)",
      "Tomar asistencia y ver las clases por profesor",
      "Gestionar alumnos, clases y reportes desde el panel"
    ],
    "participacion": "Diseño, desarrollo full-stack, deploy y mantenimiento en producción.",
    "stack": [
      "Next.js",
      "React",
      "TypeScript",
      "Supabase (PostgreSQL, Auth, Storage)",
      "Tailwind CSS",
      "Mercado Pago",
      "Resend",
      "PWA",
      "Vercel"
    ],
    "liveUrl": "https://www.muvgimnasiapostural.com/",
    "logo": "/proyectos/muv/logo/muv-isotipo.webp",
    "imagenes": {
      "laptop": "/proyectos/muv/capturas/principal.webp",
      "telefono": "/proyectos/muv/movil/movil-01.webp",
      "miniaturas": [
        "/proyectos/muv/capturas/seccion-1.webp",
        "/proyectos/muv/capturas/seccion-2.webp",
        "/proyectos/muv/capturas/seccion-3.webp",
        "/proyectos/muv/capturas/seccion-4.webp",
        "/proyectos/muv/capturas/seccion-5.webp"
      ],
      "miniaturasChicas": [
        "/proyectos/muv/capturas/seccion-1-mini.webp",
        "/proyectos/muv/capturas/seccion-2-mini.webp",
        "/proyectos/muv/capturas/seccion-3-mini.webp",
        "/proyectos/muv/capturas/seccion-4-mini.webp",
        "/proyectos/muv/capturas/seccion-5-mini.webp"
      ],
      "movil": [
        "/proyectos/muv/movil/movil-01.webp",
        "/proyectos/muv/movil/movil-02.webp",
        "/proyectos/muv/movil/movil-03.webp",
        "/proyectos/muv/movil/movil-04.webp",
        "/proyectos/muv/movil/movil-05.webp"
      ],
      "movilHd": [
        "/proyectos/muv/movil/movil-01-hd.webp",
        "/proyectos/muv/movil/movil-02-hd.webp",
        "/proyectos/muv/movil/movil-03-hd.webp",
        "/proyectos/muv/movil/movil-04-hd.webp",
        "/proyectos/muv/movil/movil-05-hd.webp"
      ],
      "video": {
        "escritorio": {
          "mp4": "/proyectos/muv/video/recorrido-escritorio.mp4",
          "webm": "/proyectos/muv/video/recorrido-escritorio.webm",
          "poster": "/proyectos/muv/video/recorrido-escritorio-poster.webp"
        },
        "movil": {
          "mp4": "/proyectos/muv/video/recorrido-movil.mp4",
          "webm": "/proyectos/muv/video/recorrido-movil.webm",
          "poster": "/proyectos/muv/video/recorrido-movil-poster.webp"
        }
      }
    }
  },
  {
    "id": "morgana",
    "titulo": "Morgana Peluquería",
    "etiqueta": "Demo aprobada",
    "categoria": "Sitio y sistema de gestión · Peluquería",
    "anio": "2026",
    "necesidad": "Una peluquería que trabajaba con un Excel y necesitaba atender desde el local y desde casa sin pisar información.",
    "solucion": "Una página con resultados reales, servicios y precios, y un panel interno de agenda, clientes, profesionales y pagos. La demo está aprobada y en camino a sistema completo.",
    "permite": [
      "Ver antes y después con un comparador",
      "Encontrar el cuidado ideal con un cuestionario",
      "Agendar la visita en tres pasos",
      "Consultar servicios y precios",
      "Gestionar agenda, clientes y pagos desde el panel"
    ],
    "participacion": "Desarrollado en colaboración con Tomás Terruli, bajo CAUCE | Soluciones Digitales.",
    "stack": [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Supabase",
      "TanStack Query",
      "Zustand",
      "Zod",
      "Vitest y Playwright"
    ],
    "liveUrl": "https://www.morganalaplata.com.ar/",
    "logo": "/proyectos/morgana/logo/morgana-logo.webp",
    "imagenes": {
      "laptop": "/proyectos/morgana/capturas/principal.webp",
      "telefono": "/proyectos/morgana/movil/movil-01.webp",
      "miniaturas": [
        "/proyectos/morgana/capturas/seccion-1.webp",
        "/proyectos/morgana/capturas/seccion-2.webp",
        "/proyectos/morgana/capturas/seccion-3.webp",
        "/proyectos/morgana/capturas/seccion-4.webp",
        "/proyectos/morgana/capturas/seccion-5.webp"
      ],
      "miniaturasChicas": [
        "/proyectos/morgana/capturas/seccion-1-mini.webp",
        "/proyectos/morgana/capturas/seccion-2-mini.webp",
        "/proyectos/morgana/capturas/seccion-3-mini.webp",
        "/proyectos/morgana/capturas/seccion-4-mini.webp",
        "/proyectos/morgana/capturas/seccion-5-mini.webp"
      ],
      "movil": [
        "/proyectos/morgana/movil/movil-01.webp",
        "/proyectos/morgana/movil/movil-02.webp",
        "/proyectos/morgana/movil/movil-03.webp",
        "/proyectos/morgana/movil/movil-04.webp",
        "/proyectos/morgana/movil/movil-05.webp"
      ],
      "movilHd": [
        "/proyectos/morgana/movil/movil-01-hd.webp",
        "/proyectos/morgana/movil/movil-02-hd.webp",
        "/proyectos/morgana/movil/movil-03-hd.webp",
        "/proyectos/morgana/movil/movil-04-hd.webp",
        "/proyectos/morgana/movil/movil-05-hd.webp"
      ],
      "video": {
        "escritorio": {
          "mp4": "/proyectos/morgana/video/recorrido-escritorio.mp4",
          "webm": "/proyectos/morgana/video/recorrido-escritorio.webm",
          "poster": "/proyectos/morgana/video/recorrido-escritorio-poster.webp"
        },
        "movil": {
          "mp4": "/proyectos/morgana/video/recorrido-movil.mp4",
          "webm": "/proyectos/morgana/video/recorrido-movil.webm",
          "poster": "/proyectos/morgana/video/recorrido-movil-poster.webp"
        }
      }
    }
  },
  {
    "id": "bilancio",
    "titulo": "Bilancio",
    "etiqueta": "En línea",
    "categoria": "App de gestión · Profesionales de oficios",
    "anio": "2026",
    "necesidad": "Plomeros, electricistas, carpinteros y otros oficios llevan la agenda, los presupuestos y los cobros entre papeles, notas y mensajes sueltos.",
    "solucion": "Una app pensada para el celular que junta agenda, presupuestos, trabajos y cobros en un solo lugar, con planes mensuales y 7 días de prueba gratis.",
    "permite": [
      "Organizar visitas y trabajos por día, semana o mes, con cómo llegar en Maps",
      "Armar presupuestos en PDF con su logo y mandarlos por WhatsApp para aprobar online",
      "Guardar cada trabajo con estado, fotos, materiales y notas",
      "Registrar señas y pagos y ver lo que falta cobrar",
      "Dictar el trabajo por voz y que el presupuesto se arme solo"
    ],
    "participacion": "Desarrollado en colaboración con Tomás Terruli, bajo CAUCE | Soluciones Digitales.",
    "stack": [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "PostgreSQL (Supabase)",
      "Motion",
      "pdf-lib",
      "MapLibre",
      "Pruebas con Playwright",
      "Vercel"
    ],
    "liveUrl": "https://bilancio-kappa-pink.vercel.app/",
    "logo": "/proyectos/bilancio/logo/bilancio-logo-original.webp",
    "imagenes": {
      "laptop": "/proyectos/bilancio/capturas/principal.webp",
      "telefono": "/proyectos/bilancio/movil/movil-01.webp",
      "miniaturas": [
        "/proyectos/bilancio/capturas/seccion-1.webp",
        "/proyectos/bilancio/capturas/seccion-2.webp",
        "/proyectos/bilancio/capturas/seccion-3.webp",
        "/proyectos/bilancio/capturas/seccion-4.webp",
        "/proyectos/bilancio/capturas/seccion-5.webp"
      ],
      "miniaturasChicas": [
        "/proyectos/bilancio/capturas/seccion-1-mini.webp",
        "/proyectos/bilancio/capturas/seccion-2-mini.webp",
        "/proyectos/bilancio/capturas/seccion-3-mini.webp",
        "/proyectos/bilancio/capturas/seccion-4-mini.webp",
        "/proyectos/bilancio/capturas/seccion-5-mini.webp"
      ],
      "movil": [
        "/proyectos/bilancio/movil/movil-01.webp",
        "/proyectos/bilancio/movil/movil-02.webp",
        "/proyectos/bilancio/movil/movil-03.webp",
        "/proyectos/bilancio/movil/movil-04.webp",
        "/proyectos/bilancio/movil/movil-05.webp",
        "/proyectos/bilancio/movil/movil-06.webp",
        "/proyectos/bilancio/movil/movil-07.webp",
        "/proyectos/bilancio/movil/movil-08.webp"
      ],
      "movilHd": [
        "/proyectos/bilancio/movil/movil-01-hd.webp",
        "/proyectos/bilancio/movil/movil-02-hd.webp",
        "/proyectos/bilancio/movil/movil-03-hd.webp",
        "/proyectos/bilancio/movil/movil-04-hd.webp",
        "/proyectos/bilancio/movil/movil-05-hd.webp",
        "/proyectos/bilancio/movil/movil-06-hd.webp",
        "/proyectos/bilancio/movil/movil-07-hd.webp",
        "/proyectos/bilancio/movil/movil-08-hd.webp"
      ],
      "video": {
        "escritorio": {
          "mp4": "/proyectos/bilancio/video/recorrido-escritorio.mp4",
          "webm": "/proyectos/bilancio/video/recorrido-escritorio.webm",
          "poster": "/proyectos/bilancio/video/recorrido-escritorio-poster.webp"
        },
        "movil": {
          "mp4": "/proyectos/bilancio/video/recorrido-movil.mp4",
          "webm": "/proyectos/bilancio/video/recorrido-movil.webm",
          "poster": "/proyectos/bilancio/video/recorrido-movil-poster.webp"
        }
      }
    }
  }
];
