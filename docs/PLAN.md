# Plan del rediseño de MC.

Trabajo por bloques. Cada bloque termina con un commit local y espera aprobación explícita antes del siguiente. Nada se publica ni se despliega sin autorización. Producción (`claude/personal-portfolio-site-in28rv`) no se toca durante el rediseño; el trabajo vive en `rediseno/bloque-1-identidad`.

Orden acordado: el Bloque 5 va antes que el 4, para que el cotizador se conecte sobre una arquitectura ya decidida.

| Bloque | Tema | Estado |
| --- | --- | --- |
| 0 | Auditoría, estrategia y planificación | Hecho |
| 1 | Identidad visual, sistema de diseño y laboratorio de vistas | Hecho (8f92112) |
| 2 | Landing pública en una sola página | Hecho (110e778) |
| 3 | Galería de proyectos interactiva | Hecho (6a9531f); correcciones visuales en la ronda del Bloque 5 |
| 5 | Arquitectura de datos, autenticación y seguridad | Hecho (d4efbbf) |
| 4 | Cotizador funcional, correcciones finales y microinteracciones | **Entregado en local, esperando aprobación** |
| 6 | Administración privada (estructura) | Siguiente, requiere aprobación |
| 7 | Solicitudes y seguimiento comercial | Pendiente |
| 8 | Presupuestos, plantillas y PDF | Pendiente |
| 9 | Clientes y proyectos | Pendiente |
| 10 | Mensualidades, cobros y comunicaciones | Pendiente |
| 11 | Dominios, infraestructura y vencimientos | Pendiente |
| 12 | Gastos, ganancias y métricas | Pendiente |
| 13 | Gestión del contenido público | Pendiente |
| 14 | Pruebas integrales, seguridad y optimización | Pendiente |
| 15 | Contenido real, enlaces definitivos y publicación | Pendiente |

## Bloque 5: qué quedó

- Correcciones visuales C1 a C6 (Sobre mí sin figura, formación y áreas, tecnologías desplegables, idiomas, carrusel de proyectos, escena sin botón de pausa, paso de contacto sin scroll).
- Arquitectura: [docs/arquitectura](arquitectura/README.md).
- 8 migraciones, datos ficticios, 101 pruebas SQL, 17 pruebas de Auth real, cliente de Auth, pantallas de acceso y ruta privada, encabezados de seguridad y escáner de secretos.
- Sin recursos remotos, sin dependencias nuevas, sin gastos.

## Bloque 4: qué quedó

- Correcciones: escena de portada continua (con la incompatibilidad WCAG 2.2.2 documentada en [animacion-portada.md](rediseno/animacion-portada.md)), acceso local real a la administración, encabezado del cotizador y del acceso a todo el ancho.
- Microinteracciones: hover, presión, selección, apariciones al hacer scroll e indicador de carga `mc-loader`.
- Cotizador funcional en local: validación en navegador y servidor, `/api/solicitudes`, idempotencia, límite por origen, campo trampa, Turnstile opcional, confirmación final. Ver [arquitectura/cotizador.md](arquitectura/cotizador.md).
- Entorno local persistente (`npm run local:*`) y pruebas de integración reales (`npm run test:local`).
- Sin recursos remotos, sin dependencias nuevas, sin gastos.

## Para publicar el cotizador (cuando se autorice)

1. Crear el proyecto de Supabase exclusivo de MC (plan Free) y aplicar las 9 migraciones.
2. Cargar en Vercel las variables de servidor (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `INTAKE_ORIGIN_SALT`) y `VITE_INTAKE_ENABLED=true`.
3. Decidir el CAPTCHA (Turnstile requiere crear el sitio en Cloudflare, gratis).
4. Probar en una vista previa de Vercel, no en producción.
