# Validación — segunda revisión del Grupo A

## Resultados

| Comprobación | Resultado |
| --- | --- |
| `npm.cmd run build` | Aprobado: TypeScript y Vite |
| `npm.cmd run lint` | Aprobado sin advertencias |
| `node --test tests/unit/admin-a.test.ts` | **28/28 aprobadas** |
| `npx.cmd playwright test -c playwright.admin.config.ts` | **38/38 aprobadas** en la última ejecución completa |
| `node tests/admin/production-check.mjs` | Aprobado: build público sin entrada/app/datos de preview; compilación explícita también excluye el prototipo |
| `npm.cmd test` | **74/75 aprobadas**: único fallo heredado CSP/CRLF |
| Revisión focalizada de suites públicas heredadas | **9/10 aprobadas**: nueve casos del carrusel aprobados; aserción de acceso fija al puerto 5198 |
| Capturas | **72 imágenes** nuevas, con índice y manifest en `revision-2/` |
| Archivos protegidos respecto de `fa305b9` | Sin cambios en landing/laboratorio público, cotizador, autenticación, Supabase, dependencias y configuración productiva |

Además de la pasada completa, se aprobaron las comprobaciones focalizadas finales de WhatsApp (intercepción de la ventana externa verificada) y Estadísticas. El último ajuste visual identifica la ganancia como estimada y sus seis capturas correspondientes se actualizaron.

El probe de compilación explícita de la preview emite la advertencia heredada de Lightning CSS por `@theme` al procesar esa entrada extraordinaria; sus aserciones pasan. El build habitual termina correctamente. No se modifica CSS público ni seguridad para silenciarla.

## Cobertura

Pruebas de lógica: datos relacionados y escenarios, lectura independiente, contratación sin duplicados, archivo/reapertura, propuesta/duplicación/edición sin envío implícito, envío confirmado, generación mensual única, vigencias de abonos, pagos parciales y adicionales, completar saldos, anulaciones con motivo, rechazos de importes/fechas inválidos, cálculos económicos, costos en moneda original, conversión bidireccional y porcentajes sin base previa, cohortes/distribución sin doble conteo, snapshots incompletos, reset y PDF con estructura/offsets válidos.

Recordatorios: días **1, 5, 6, 10 y 11**, límites de medianoche UTC frente a Buenos Aires, primer nombre del contacto, enlace sin teléfono, apertura independiente de confirmación y ausencia de recordatorio para abonos saldados. La ventana externa se intercepta a nivel de contexto del navegador durante la prueba.

Navegador: navegación, menú y engranaje, lectura, búsqueda/filtros/paginación conservados, modales y descarte, foco/scroll, altas, contratación, PDF y envío explícito, edición de abonos con vigencia, seguimiento del servicio, pagos y anulaciones con reflejo en Inicio/Clientes/Cobros/Estadísticas, períodos, conversión sin filtrar, gráficos y privacidad, plantillas persistentes, notificaciones, perfil/reset, cierre exclusivamente visual y reapertura de enlaces directos.

La matriz incluye **84 recorridos de vistas principales** (7 × 6 resoluciones × 2 temas), **42 recorridos de fichas/formularios** (7 × 3 anchos × 2 temas), más formularios de pago y flujos adicionales. Se controlan anchos, recortes, dimensiones de modales, errores de ejecución y ausencia de peticiones externas al cargar las vistas. El menú de escritorio no necesita scroll vertical en las alturas solicitadas.

Resoluciones: 1920×1080, 1440×900, 1366×768, 768×1024, 390×844 y 360×800, claro/oscuro. Fichas adicionales en 1440/390/360. Contraste base AA y movimiento reducido comprobados en ambos temas.

## Fallos heredados revisados

La prueba `tests/unit/security-config.test.ts:12` calcula el hash exacto del script inline de `index.html`. El checkout de Windows tiene CRLF, mientras la CSP guarda el hash LF:

- LF: `OvLeuBfDAfLd2VkFSKWv5eyGJbVmzL+FAdCc3OkmsQY=`.
- CRLF: `M311ili00cJZGurOwBiLNe63SzqRe1JfAp3pPJ4hpbA=`.

`index.html`, `vercel.json` y esa prueba permanecen intactos. Se reproduce el mismo fallo de las entregas previas; no se presenta la suite general como totalmente aprobada.

Se volvió a ejecutar el carrusel público completo: **9/9 aprobadas**, incluidos navegación por flechas, teclado, scroll manual y restauración de posición/foco. Los dos fallos documentados antes no se reprodujeron en esta ejecución.

Se revisó también `tests/e2e/acceso.spec.ts:148`. La redirección segura llegó a `http://localhost:5207/#/lab/privado`, pero la aserción exige literalmente `http://localhost:5198/#/lab/privado`. Se usó un servidor temporal separado en 5207, con Auth completamente simulado, para no reutilizar ni alterar entornos de trabajo existentes. No se editó la prueba original ni la autenticación para ocultar esa dependencia del puerto.

## Incidencias propias corregidas

Las primeras pasadas detectaron precarga incompleta al elegir una solicitud para un presupuesto, recorrido del foco que podía salir momentáneamente del modal, recuperación visual del perfil después del reset y reapertura del mismo enlace directo tras cerrar una ficha. Se corrigieron en el prototipo y quedaron cubiertas por pruebas.

También se ajustaron selectores de prueba para excluir copias ocultas de navegación y esperar la inicialización del store. Una ejecución perdió un contexto por recarga durante escrituras concurrentes; la pasada completa final se realizó sin modificar archivos mientras corría el navegador. No se atribuye ese fallo de ejecución a un defecto visual.

## Límites

No se ejecutaron migraciones, bases locales/remotas, operaciones de Supabase, cambios de contraseñas, 2FA real, transferencias, APIs, mensajes a números reales ni despliegues. La suite pública se revisó de forma focalizada, no completa. Se verificó la exclusión productiva de la preview; no se afirma una auditoría completa de seguridad o contabilidad.

Chrome instalado, sin descargar navegadores ni instalar dependencias. No se probó hardware móvil real, Safari/Firefox o lectores de pantalla. Las reglas provisionales y decisiones pendientes están en [revision-2/DECISIONES.md](revision-2/DECISIONES.md).

## Repetir

```powershell
npm.cmd run build
npm.cmd run lint
node --test tests/unit/admin-a.test.ts
npx.cmd playwright test -c playwright.admin.config.ts
node tests/admin/production-check.mjs
npm.cmd test
node tests/admin/capture.mjs
npx.cmd playwright test -c tests/admin/public-review.config.mjs --grep 'Carrusel de proyectos|redirección segura'
```

No escribir archivos del proyecto durante la suite de navegador: Vite puede recargar las páginas. `test-results/admin-a` y `test-results/public-review` son artefactos efímeros ignorados por Git. Las capturas que se entregan están versionadas en `docs/grupo-a/revision-2/capturas/`.
