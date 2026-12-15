# Validación del Grupo A

Entorno: Windows, Node y dependencias ya presentes, Chrome instalado usado mediante `channel: chrome`. Sin descargas de navegadores, dependencias adicionales, servicios remotos o recursos pagos.

## Resultados ejecutados

| Comprobación | Resultado |
| --- | --- |
| `npm ci --offline --no-audit --no-fund` | OK, 51 paquetes del lock/caché local; sin nuevas dependencias |
| `npm run build` | OK, TypeScript comprueba también `src/admin`; build productivo conserva su entrada habitual |
| `npm run lint` | OK, sin advertencias en la ejecución final |
| `node --test tests/unit/admin-a.test.ts` | **7/7 aprobadas** |
| `npx playwright test -c playwright.admin.config.ts` | **30/30 aprobadas**, última ejecución completa sobre la versión final |
| `node tests/admin/production-check.mjs` | OK: entrada demo ausente del build habitual y contenido administrativo excluido incluso al compilar explícitamente la preview |
| `node tests/admin/capture.mjs` | OK, capturas reales reproducibles en ambos temas, escritorio, notebook, móvil y paneles |
| `node tests/admin/zoom-inspect.mjs` | OK: ampliación CSS al 200 %, viewport 1280, documento 1265, ningún elemento inspeccionado fuera del ancho |
| `npm test` | **53/54 aprobadas**. La restante falla por hash CSP/CRLF del archivo heredado, detallado abajo |
| Suite e2e original con configuración independiente | Primera ejecución: **60/65 aprobadas**. Se repitieron únicamente los cinco fallos: **2 aprobaron y 3 persistieron**; detalles abajo |
| Comparación de archivos compartidos contra `d4efbbf` | Sin diferencias en landing, cotizador, Auth, router, dependencias, Vite, políticas, migraciones, tests e2e originales y seguridad |

El probe de build explícito de la preview pasa sus aserciones. Su compilación aislada imprime una advertencia de Lightning CSS sobre `@theme` al procesar la hoja heredada como entrada separada; el build habitual termina sin esa advertencia. Este probe no escribe archivos ni cambia la configuración de producción.

## Cobertura administrativa

- Navegación, sección activa, historial de atrás, destinos futuros explícitos.
- Sidebar expandida/contraída, preferencias tras recarga y acceso por teclado.
- Tema y persistencia; claro y oscuro.
- Privacidad en indicadores, vencimientos, gráfico, tabla de valores y nombres accesibles; se oculta el gráfico completo, no se confunde con cero.
- ARS/USD separados, selección con flechas y persistencia.
- Búsqueda sin tildes, filtros, orden, detalle y limpieza de filtros.
- Paginación de 1.000 registros con cuatro filas por página y controles deshabilitados en los extremos.
- Notificaciones leídas/no leídas, lectura individual/global, persistencia, vacío y destino.
- Escenarios vacío, un registro, carga, error y recuperación.
- Accesos rápidos pendientes, sin guardado comercial.
- Configuración, campos de solo lectura y seguridad pendiente de integrar.
- Componentes: formulario de demostración, confirmación, panel lateral, mensajes y regreso del foco.
- Navegación móvil modal, ciclo completo de foco, Escape y destino activo.
- Roles y nombres accesibles, un único h1/main, salto al contenido y contraste de los textos de tokens sobre la superficie.
- Movimiento reducido y supresión de movimiento al usar teclado.
- Ausencia de errores de JavaScript y solicitudes externas en el recorrido probado.
- Datos normales/extremos en **320×740, 390×844, 768×1024, 1280×640, 1440×900 y 1920×1080**, con ambos temas.
- Contenido ampliado al 200 %, importes grandes completos y sin ancho extra de página.
- Tabla de cifras extremas a 320 px: columnas legibles, región enfocada con scroll local mediante teclado y sin desbordar la página.

La suite original también ejecutó su auditoría de 16 anchos para ambos temas, alturas bajas, menú móvil y contraste: esas pruebas aprobaron. Sus pantallas son las del commit base, incluida la administración histórica del laboratorio; no se confunden con la nueva matriz de Grupo A.

## Fallos heredados y compatibilidad del entorno

### CSP y finales de línea

La prueba `tests/unit/security-config.test.ts:12` calcula el hash del script en línea de `index.html`. Git en Windows materializó CRLF; `vercel.json` conserva el hash del contenido original LF.

Verificación realizada:

- El contenido de `index.html`, normalizado a LF, es idéntico al de `git show d4efbbf:index.html`.
- Hash del script en el commit base: `OvLeuBfDAfLd2VkFSKWv5eyGJbVmzL+FAdCc3OkmsQY=`; está en la política.
- Hash del script con CRLF en el checkout: `M311ili00cJZGurOwBiLNe63SzqRe1JfAp3pPJ4hpbA=`; no está en la política.

No se modificó ni la landing ni la política para hacer pasar esta prueba. Resolver en la integración la política de finales de línea con Claude, conservando un hash CSP exacto. No relajar CSP con `unsafe-inline`.

### Regresiones e2e originales

Se ejecutaron con `playwright.grupo-a-regression.config.ts`: mismo código y Auth simulado de las pruebas originales, servidor separado en 5207. El primer lanzamiento compartió por error el directorio de artefactos con la suite administrativa, lo que produjo dos errores ENOENT al cerrar contextos. Se corrigió la configuración propia para usar carpetas diferentes y se repitieron esos casos: validación del acceso y proyecto en 1280×650 aprobaron. No se cambiaron sus tests ni su implementación.

Tres casos siguen fallando en esa repetición aislada:

| Caso original | Observación | Tratamiento |
| --- | --- | --- |
| `acceso.spec.ts:148`, destino externo ignorado | La aplicación llega correctamente a `http://127.0.0.1:5207/#/lab/privado`; la aserción exige literalmente `http://localhost:5198/#/lab/privado` | Incompatibilidad de puerto/origen del test con el aislamiento solicitado. Se conserva intacto para que Claude lo adapte después |
| `carrusel.spec.ts:93`, wheel horizontal | La prueba espera scroll >100 y obtiene 0 | Fallo reproducido en la landing heredada; no se interviene por restricción de alcance |
| `carrusel.spec.ts:106`, restauración al cerrar detalle | Diferencia de scroll vertical observada: 531 frente al máximo esperado <2 | Fallo reproducido en el carrusel heredado; se documenta para Claude |

No se afirma que la suite original completa esté verde. La nueva administración no se importa desde la landing ni se monta en esas rutas heredadas.

Comando de repetición usado:

```powershell
npx playwright test -c playwright.grupo-a-regression.config.ts --workers=1 -g 'validación del formulario antes de enviar|redirección segura: un destino externo se ignora|scroll horizontal del panel|al cerrar el detalle vuelven|pantalla completa sin scroll ni recortes en 1280'
```

## No ejecutado / no afirmado

- Pruebas pgTAP, reset de base, integración GoTrue/PostgREST y comandos de Docker: podrían alterar los servicios del trabajo paralelo y no son necesarios para una fuente demo sin base de datos.
- Suite completa `test:security` y tests de encabezados productivos: el acceso, las políticas y la publicación no se modifican ni integran en esta etapa. El aislamiento de la nueva entrada sí se verificó mediante el probe de build.
- Auditoría axe, lector de pantalla real, Safari, Firefox, dispositivos físicos y RTL. No se agregaron herramientas para ello ni se afirma certificación de accesibilidad.
- Servicios productivos, correos, push, automatizaciones, base remota, merge, push y deploy.

## Repetir las verificaciones

```powershell
npm run build
npm run lint
node --test tests/unit/admin-a.test.ts
npx playwright test -c playwright.admin.config.ts
node tests/admin/production-check.mjs
```

Para regenerar capturas, iniciar primero la preview en 5206 y ejecutar:

```powershell
node tests/admin/capture.mjs
node tests/admin/zoom-inspect.mjs
```

Los resultados efímeros y traces permanecen bajo `test-results/` ignorado por Git. Las capturas de entrega se versionan en `docs/grupo-a/capturas/`.
