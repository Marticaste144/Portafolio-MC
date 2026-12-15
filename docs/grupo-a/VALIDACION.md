# Validación — revisión integral del Grupo A

## Resultado final

| Comprobación | Resultado |
| --- | --- |
| `npm run build` | Aprobado; TypeScript incluye todo `src/admin` y el build público conserva su entrada original |
| `npm run lint` | Aprobado sin advertencias |
| `node --test tests/unit/admin-a.test.ts` | **19/19 aprobadas** |
| `npx playwright test -c playwright.admin.config.ts` | **40/40 aprobadas** en la última ejecución conjunta |
| `node tests/admin/production-check.mjs` | Aprobado: entrada no incluida en el build público; una compilación explícita también excluye app, fixtures y acceso a sesión |
| `npm test` | **65/66 aprobadas**; persiste el fallo heredado de CSP/CRLF explicado abajo |
| `node tests/admin/capture.mjs` | **64 capturas reales** e índice generado; las dos de Inicio móvil actualizadas al orden final |
| Comparación de archivos protegidos contra `7f13b81` | Sin diferencias |

El probe explícito de producción muestra una advertencia de Lightning CSS sobre `@theme` al procesar la hoja heredada fuera de su entrada habitual. Sus aserciones pasan; el build habitual termina limpio. No se cambia la política de seguridad para silenciarla.

## Cobertura de las pruebas nuevas

**Dominio local, 19 casos:** cantidades, referencias entre registros, cuatro estados de solicitudes, lectura independiente, guardado/duplicación sin envío, envío confirmado, contratación idempotente, reutilización de cliente existente, archivo/recuperación, pagos que cambian métricas sin mezclar monedas, alta/edición de cobros, renovaciones y responsable del pago, hitos, conversión, rutas secundarias y retiradas, snapshots incompatibles/truncados, restablecimiento, cronología y borradores que no envían mensajes.

**Navegador, 40 casos:** encabezado y menú aprobados; tema/moneda/privacidad persistentes; alta/edición y filtros de solicitudes; archivo/recuperación; solicitud → propuesta → preview/descarga → envío → cliente; versiones/duplicación; fichas relacionadas; proyectos/hitos; cobros/recibos con reflejo en Inicio y después de recargar; períodos anteriores; alta/edición/renovación de recursos; estadísticas; notificaciones; perfil/seguridad/reset; menú móvil/foco; estados vacíos/error/carga; accesos rápidos; cierre visual; datos extremos; paginación; contraste AA y movimiento reducido.

La matriz de las vistas principales realiza **108 recorridos**: nueve módulos × seis resoluciones × dos temas. Las fichas y formularios agregan **78 recorridos**: trece rutas × tres anchos × dos temas. Se controlan ancho de página, controles/indicadores recortados, una única región principal/título, ausencia de placeholders, errores de ejecución y solicitudes a otros orígenes.

Resoluciones de vistas principales:

- 1920×1080.
- 1440×900.
- 1366×768.
- 768×1024.
- 390×844.
- 360×800.

Fichas/formularios: anchos 1440, 390 y 360, con ambos temas. Se comprueba también que el menú no necesita scroll vertical en las alturas habituales de escritorio.

Chrome instalado se utiliza mediante `channel: chrome`. No se descargaron navegadores, agregaron dependencias o crearon servicios.

## Fallo heredado reproducido

`tests/unit/security-config.test.ts:12` calcula el hash exacto del script inline de `index.html`. El checkout de Windows tiene CRLF; la CSP del commit conserva el hash del original LF.

- Hash original LF: `OvLeuBfDAfLd2VkFSKWv5eyGJbVmzL+FAdCc3OkmsQY=`.
- Hash con CRLF: `M311ili00cJZGurOwBiLNe63SzqRe1JfAp3pPJ4hpbA=`.
- `index.html`, `vercel.json` y esa prueba están intactos respecto de `7f13b81`.

Es el mismo fallo de la entrega inicial. No se modifica la landing ni la CSP porque están fuera de esta tarea. No se presenta la suite general como completamente aprobada.

La entrega inicial también había documentado una aserción e2e fijada al puerto 5198 y dos fallos del carrusel público. No se repitió esa suite de once minutos en esta revisión: sus archivos y rutas no cambiaron. La validación de esta ejecución corresponde al prototipo administrativo y a la suite unitaria existente; no se atribuyen resultados antiguos a una ejecución nueva.

## Incidencias de pruebas corregidas

Las primeras pasadas detectaron selectores demasiado amplios en las pruebas propias, una expectativa incorrecta del total de páginas activas y una colisión de artefactos al lanzar dos instancias de Playwright con el mismo output. La ejecución final usa una sola instancia, con dos workers y las dos suites, y termina **40/40**. No se cambió ninguna prueba ajena para hacerla pasar.

Se corrigieron además dos problemas reales de interacción: superposición transitoria al encadenar confirmaciones y nombres duplicados en controles de cierre del contacto. Los borradores y la restauración de perfil también tienen resultado local verificable.

## Qué no se ejecutó ni se afirma

- Acceso a Supabase, pgTAP, Docker, reset de bases o integración de autenticación: no intervienen en esta preview y podrían afectar al trabajo paralelo.
- Seguridad real, cambio de contraseña, 2FA, correos, WhatsApp, push, transferencias, proveedores o renovaciones externas.
- Suite completa de publicación/encabezados productivos; la exclusión de la preview sí se comprobó mediante build.
- Teléfono físico, Safari, Firefox, axe y lectores de pantalla reales. El tacto, teclado del sistema y safe areas necesitan revisión en dispositivo.
- Generador PDF, restauración de versiones antiguas de documentos o reglas contables definitivas.

## Repetir

```powershell
npm run build
npm run lint
node --test tests/unit/admin-a.test.ts
npx playwright test -c playwright.admin.config.ts
node tests/admin/production-check.mjs
```

Con el servidor disponible en 5206:

```powershell
node tests/admin/capture.mjs
```

Los traces y resultados efímeros quedan en `test-results/admin-a`, ignorado por Git. Las capturas de la entrega se versionan en `docs/grupo-a/revision-integral/capturas`, con índice y manifest de ruta, tema y dimensiones.
