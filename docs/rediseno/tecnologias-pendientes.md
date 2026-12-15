# Tecnologías: criterio de verificación

El desplegable «Tecnologías y herramientas» de Sobre mí (`src/lab/data/about.ts`) muestra **solo** tecnologías con evidencia en repositorios o proyectos reales de Martina. No hay barras, porcentajes ni niveles.

## Criterio
Una tecnología se muestra si cumple al menos uno:
- Se usa en código de un proyecto entregado o en desarrollo (dependencia, configuración o código propio).
- Se usó en un proyecto de la carrera con entrega verificable.

En la base de datos (Bloque 5) esto quedó como `technologies.verified` + `technologies.evidence`: el público solo ve las verificadas.

## Estado al Bloque 5
- Todo lo que listaba la versión en producción (`src/data/profile.ts`: React, TypeScript, Next.js, Vite, React Router, Supabase, Mercado Pago API, Resend, Git, GitHub, Vercel) está verificado y sigue en las 9 categorías nuevas.
- **No hay tecnologías pendientes de verificación en este momento.** No se agregó nada sin evidencia.

## Cómo agregar una
1. Indicar la evidencia (proyecto y archivo, o materia y entrega).
2. Sumarla a la categoría que corresponda en `about.ts` (y, cuando exista la administración, cargarla con `verified = true`).
3. Si no hay evidencia, se anota acá como pendiente y no se publica.
