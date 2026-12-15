# Plan del rediseño de MC.

Trabajo por bloques. Cada bloque termina con un commit local y espera aprobación explícita antes del siguiente. Nada se publica ni se despliega sin autorización. Producción (`claude/personal-portfolio-site-in28rv`) no se toca durante el rediseño; el trabajo vive en `rediseno/bloque-1-identidad`.

Orden acordado: el Bloque 5 va antes que el 4, para que el cotizador se conecte sobre una arquitectura ya decidida.

| Bloque | Tema | Estado |
| --- | --- | --- |
| 0 | Auditoría, estrategia y planificación | Hecho |
| 1 | Identidad visual, sistema de diseño y laboratorio de vistas | Hecho (8f92112) |
| 2 | Landing pública en una sola página | Hecho (110e778) |
| 3 | Galería de proyectos interactiva | Hecho (6a9531f); correcciones visuales en la ronda del Bloque 5 |
| 5 | Arquitectura de datos, autenticación y seguridad | **Entregado, esperando aprobación** |
| 4 | Cotizador funcional y recepción de solicitudes | Siguiente, requiere autorización |
| 6 | Administración privada (estructura) | Pendiente |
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

## Para empezar el Bloque 4 (cuando se autorice)

1. Aprobar la arquitectura y resolver al menos: CAPTCHA (sí/no), plan de Vercel, texto de consentimiento ([decisiones pendientes](arquitectura/decisiones-pendientes.md)).
2. Autorizar la creación del proyecto de Supabase exclusivo de MC (plan Free) y aplicar las migraciones.
3. Crear `api/solicitudes` (función de Vercel): validación, CAPTCHA, hash de origen, llamada a `submit_quote_request` con la clave de servicio.
4. Conectar el botón «Enviar solicitud» del cotizador, con estados de envío, error y confirmación.
5. Probar en una vista previa de Vercel, no en producción.
