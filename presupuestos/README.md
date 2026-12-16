# Presupuestos con Claude y Canva · Grupo C (prueba de concepto)

Rama `feature/presupuestos-grupo-c`. Trabajo aislado en `presupuestos/`: no toca la administración, la landing, el cotizador ni Supabase. Sin push, merge ni deploy.

## 1. Veredicto de viabilidad

**Se puede hacer todo el flujo con Claude Pro + Canva Pro, sin pagar nada extra, pero no 100 % desde la administración.** El tramo Canva funciona desde Claude (claude.ai o Claude Code) con el conector oficial de Canva. La administración prepara los datos y guarda el resultado.

| Pieza | ¿Funciona con mis planes? | Fuente |
|---|---|---|
| Conector de Canva (MCP) en Claude | Sí. Gratis, en todos los planes de Canva. Cada persona inicia sesión con su cuenta (OAuth). | [Canva MCP](https://www.canva.dev/docs/apps/mcp/), [conector en Claude](https://claude.com/marketplace/connectors/canva) |
| Autofill y Brand Templates | **Sí, con Canva Pro desde el 23/09/2026** (antes solo Enterprise). Canva avisa que más adelante habrá límites de uso. | [Anuncio oficial](https://community.canva.dev/t/autofill-apis-are-now-available-on-canva-pro-and-above/8922), [autofill-design](https://www.canva.dev/docs/apps/mcp/tools/autofill-design/) |
| Copiar un diseño y editar sus textos (`copy-design` + transacción de edición) | Sí, en todos los planes. | [Herramientas MCP](https://www.canva.dev/docs/apps/mcp/tools/) |
| Exportar a PDF (`export-design`) | Sí. Con Pro, calidad Pro y elementos premium incluidos. El enlace de descarga vence a las 24 h. | [Herramientas MCP](https://www.canva.dev/docs/apps/mcp/tools/), [Exports](https://www.canva.dev/docs/connect/api-reference/exports/) |
| Subir el logo del cliente (`upload-asset-from-url`) | Sí, pero **necesita una URL pública** del logo. | [Herramientas MCP](https://www.canva.dev/docs/apps/mcp/tools/) |
| Llamar a Canva **desde la administración** (Connect API) | **No es viable hoy sin costo ni trámites.** Una integración privada exige Canva Enterprise. Una pública exige la revisión de Canva. Las «service apps» exigen un plan Business o Teams y créditos pagos. | [Revisión de apps](https://www.canva.dev/docs/apps/app-review-process/), [Integraciones](https://www.canva.dev/docs/connect/creating-integrations/) |
| Llamar a Claude desde la administración | Exigiría la API de Anthropic, que se paga aparte de Claude Pro. **Descartado** por la regla de no generar costos. | — |

**Límites del MCP** (por usuario): 300 pedidos por minuto en total. Algunas herramientas tienen un límite propio: `autofill-design` 60/min, `export-design` 20/min y `copy-design` 20/min. Para presupuestos sobra.

**Verificado con tu cuenta el 16/12/2026** (ver §5): subir la plantilla, marcar campos, Autofill, reacomodar y exportar a PDF funcionan desde Claude Code con el conector de Canva. **Autofill funciona sobre un diseño común con campos marcados**: no hace falta crear ni publicar una plantilla de marca. Los campos se marcan con `edit-design-v2` (`set_autofill_field`), sin pasar por el editor de Canva.

## 2. Flujo recomendado (semiautomático, costo cero)

```
Administración (futuro)              Claude + conector Canva                 Canva (editor)
─────────────────────────            ────────────────────────────            ─────────────────
1. Elegís solicitud o cliente
2. Escribís instrucciones
3. «Copiar consigna» ───────────────▶ 4. Claude redacta el contenido
                                        (JSON, sin inventar precios)
5. Pegás la respuesta, revisás
   importes y textos, vista previa
6. «Copiar consigna Canva» ─────────▶ 7. Autofill del diseño maestro MC
                                        y reacomodo de la hoja
                                     8. Te devuelve vista previa + enlace ──▶ 9. Ajustás lo que
                                                                               quieras (logo,
                                                                               páginas, textos)
                                     10. «Exportá a PDF» ◀──── aprobás
11. Pegás el enlace de edición y
    subís el PDF → versión N
12. «Marcar enviada» → congelada
```

- **Edición:** siempre en Canva. No se construye un editor propio.
- **Diseño editable:** queda en tu cuenta de Canva. La administración guarda el enlace de edición de cada versión.
- **Versiones:** cada PDF guardado es una versión nueva. Una versión enviada queda congelada, como define el modelo de datos (`quote_versions`).
- **Respaldo sin Canva:** la vista previa se puede guardar como PDF desde el navegador, con la misma identidad.

## 3. Cómo conectar Canva (lo hacés vos)

Elegí una de las dos formas, o ambas:

**claude.ai (web o escritorio)**
1. Configuración → Conectores → buscá **Canva** → Conectar.
2. Iniciá sesión con tu cuenta de Canva Pro y aceptá los permisos.
3. En una conversación, activá el conector desde el menú de herramientas.

**Claude Code** (en una terminal interactiva, no en esta sesión):
```bash
claude mcp add --transport http canva https://mcp.canva.com/mcp
```
Después ejecutá `/mcp`, elegí **canva** → *Authenticate* e iniciá sesión en el navegador. La URL es la que publica el directorio de conectores de Claude. Si Canva la cambiara, el directorio muestra la vigente.

No hace falta crear apps en el Developer Portal ni guardar claves: el inicio de sesión es OAuth y el token queda en Claude, no en el repositorio.

## 4. Plantilla maestra

En `salida/plantilla/` hay dos PDF con marcadores `{{campo}}`, construidos con la identidad MC.: hoja blanca, Sora en títulos, Geist en el resto, violeta solo en el punto del logo y en los marcadores de sección, y sin portada.

- `maestro-1-plan.pdf`: una página con propuesta, qué incluye, inversión y condiciones.
- `maestro-2-3-planes.pdf`: propuesta, tarjetas de 3 planes y condiciones. Para 2 planes se borra una tarjeta.

**Ya está en tu Canva** (16/12/2026): diseño **«MC · Presupuesto maestro (2-3 planes)»**, ID `DAHd25TFawY`, con 25 campos de Autofill marcados. La demo lo usa por defecto (`DISENO_MAESTRO_ID` en `lib/presupuesto.mjs`).

Cómo se armó, todo desde Claude Code y sin pasos manuales:
1. `create-upload-url` + POST del PDF `maestro-2-3-planes.pdf`. La subida es privada, a tu cuenta: no se publica en ningún lado.
2. `create-design` con ese archivo como referencia → diseño A4 editable, fiel al PDF (mismos textos, colores y marcadores).
3. `edit-design-v2` con `set_autofill_field` sobre cada `{{campo}}` → `get-design-dataset` confirma los 25 campos.

Campos compuestos: Autofill reemplaza el texto entero de un elemento, así que las líneas que mezclan datos usan un solo campo: `encabezado` (número, fecha y validez), `para` (negocio · contacto) y `logo_texto` (el nombre del negocio en el recuadro del logo). El resto son los de `camposCanva()`: `titulo`, `resumen`, `planN_nombre`, `planN_descripcion`, `planN_pago_unico`, `planN_abono`, `planN_funciones_cortas`, `forma_de_pago`, `plazo`, `incluye`, `no_incluye` y `notas`. Las listas van sin viñeta: la viñeta la pone el formato de lista de la plantilla.

Falta `maestro-1-plan.pdf` (para presupuestos de un plan, como Barbería Norte). Se carga igual, en 3 llamadas. Mientras tanto, el maestro de 2-3 planes sirve para un plan borrando las tarjetas 2 y 3.

## 5. Prueba real con tu cuenta (16/12/2026)

| Paso | Herramienta | Resultado |
|---|---|---|
| Conector y plan | `search-brand-templates`, `list-brand-kits` | Funciona. 0 plantillas de marca y 2 kits (Crearte). |
| Subir la plantilla | `create-upload-url` + POST | Funciona con un archivo local, sin URL pública. |
| Convertirla en diseño | `create-design` con referencia | Diseño A4 fiel al PDF. |
| Marcar campos | `edit-design-v2` → `set_autofill_field` | 25 campos. |
| **Autofill** | `autofill-design` con `design_id` | **Funciona en Canva Pro** y crea un diseño nuevo sin tocar el maestro. |
| Reacomodar | `edit-design-v2` (63 operaciones) | Funciona. Las líneas no se pueden mover ni redimensionar: se borran y se crean de nuevo. |
| Exportar | `export-design` PDF A4, calidad Pro | 1 página, 68 KB. |

**Presupuesto de Pilates generado:** «Presupuesto MC-2026-0101 v1 · Estudio Raíz Pilates», ID `DAHd29Vv808`. El PDF exportado está en `salida/canva/MC-2026-0101-v1-canva.pdf`.

Lo que aprendimos:
- **Autofill no reacomoda.** Los textos crecen hacia abajo y se pisan, la tarjeta del plan 3 queda vacía y se pierden las negritas dentro de una línea. Por eso la consigna incluye un paso 3: Claude abre una transacción, borra lo que sobra, ensancha y reubica según la altura real, y recupera las negritas. Ya no hace falta tocar nada a mano.
- El validador de `edit-design-v2` marca como «superposición» cualquier texto dentro de una tarjeta o recuadro. Son falsos positivos: se confirma con `commit_despite_warnings` después de mirar la vista previa.
- Canva reemplazó Sora y Geist por fuentes parecidas de su catálogo. Para que el PDF sea idéntico, subí las fuentes a tu Kit de marca (Marca → Fuentes) y pedile a Claude que las aplique al maestro.
- La franja violeta del plan recomendado tiene esquinas rectas sobre la tarjeta redondeada, igual que en el PDF original. Es un detalle para pulir en el maestro.

**Pasos manuales que quedan:** pegar la consigna en Claude, aprobar la vista previa, descargar el PDF (el enlace vence en 6 a 24 h) y subirlo en el paso 3 de la demo. No se probó subir un logo, porque Canva lo pide desde una URL pública.

## 6. Biblioteca de funcionalidades

`lib/biblioteca.mjs` tiene 48 funcionalidades en 6 categorías y 10 rubros:
- Pilates, peluquería o barbería, estética, odontología, consultorio médico, veterinaria, idiomas, comercio, profesionales y otro.

Así está armada:
- Cada funcionalidad se describe una sola vez, en lenguaje simple: qué hace y qué gana el negocio.
- Cada rubro trae sus **sugeridas**, en orden de importancia, y **reescrituras** con su vocabulario. Por ejemplo, «Registro de clientes» pasa a «Registro de pacientes», «Tutores y mascotas» o «Registro de alumnas y alumnos», sin cambiar el id.
- `cotizador` enlaza cada funcionalidad con el id del catálogo del cotizador público. Así una solicitud se convierte en presupuesto sin traducir nada a mano, y un test verifica que esos ids existan.
- Se combinan libremente entre planes, y cada texto se puede personalizar por presupuesto.

## 7. Demo

```bash
node presupuestos/demo/server.mjs 5190     # http://127.0.0.1:5190/
```

- Solo escucha en 127.0.0.1 y no tiene dependencias.
- Usa tres solicitudes ficticias: Estudio Raíz Pilates, Barbería Norte y Consultorio Dental Sosa (en USD, con 3 planes).
- Los datos quedan en el navegador: borradores en localStorage y versiones con su PDF en IndexedDB.
- Pasos: **Contenido** (consigna para Claude, aplicar respuesta, editor de planes, funcionalidades, condiciones y estructura de páginas) → **Canva** (consigna, datos de Autofill y enlace de edición) → **PDF y versiones** (subir, ver, descargar, marcar enviada y usar como base).
- La vista previa avisa si algo no entra en la hoja, en vez de recortarlo. El control compara el pie de página con el área útil de la hoja. La primera versión comparaba el pie con el bloque anterior y nunca detectaba nada: así se escondía que Barbería Norte no entraba en una página.

## 8. Pruebas

```bash
node --test "presupuestos/tests/*.test.mjs"              # 13 pruebas unitarias
node presupuestos/demo/server.mjs 5190 &                  # luego:
MC_NODE_MODULES=../Portafolio-MC/node_modules node presupuestos/tests/e2e.mjs
```

- `MC_NODE_MODULES` hace falta solo si el worktree no tiene `node_modules`.
- El e2e usa el Chrome instalado, como `playwright.config.ts`.
- Recorre las 3 solicitudes en escritorio (1440 px) y celular (390 px): consigna, respuesta, Canva, 2 versiones, ver, descargar y congelar.
- Verifica que no haya errores de consola, scroll horizontal ni contenido que no entre en la hoja.
- Genera los PDF de ejemplo, las plantillas maestras y las capturas en `salida/`.
- Para la prueba, el PDF que se sube en lugar del de Canva es el de la vista previa. Así está indicado en el código.

## 9. Integración futura con la administración

El modelo ya calza con las tablas diseñadas (migración 5, `docs/arquitectura/modelo-de-datos.md`):

| Demo | Tabla |
|---|---|
| `numero`, `titulo`, `moneda`, `solicitudId` / `clienteId` | `quotes` |
| `version`, `condiciones`, `validoHasta`, PDF, estado enviada | `quote_versions` (`pdf_document_id`, `sent_at`) |
| `planes` | `quote_sections` |
| funcionalidades e importes | `quote_items` |
| biblioteca | `quote_templates` / catálogo nuevo |

Faltaría agregar a `quote_versions` los campos `canva_design_id` y `canva_edit_url`, y guardar el PDF en Storage con RLS, como el resto de los documentos.

## 10. Decisiones que necesito que apruebes

1. **Flujo semiautomático** (§2) en lugar de integrar Canva o Claude por API. Es la única opción sin costo.
2. **Autofill sobre el diseño maestro** (probado en §5) en lugar de una plantilla de marca: funciona igual y no hay que publicar nada. La plantilla de marca y la copia del diseño quedan como alternativas en la consigna.
3. **Extensión según el contenido, sin máximo de páginas.** `paginas()` estima la altura de cada bloque (calibrada con mediciones en Chrome y con 6 mm de margen) y los acomoda en hojas A4. «Qué incluye» puede seguir en la página siguiente con la marca «(continuación)». El orden es: con 1 plan, propuesta → qué incluye → inversión → condiciones; con varios planes, propuesta → planes → condiciones → comparación. La demo y el e2e miden en el navegador y avisan si algo no entra.
4. **Contacto en el documento:** WhatsApp y correo públicos del perfil en el bloque «¿Avanzamos?».
5. **Logos de clientes:** Canva solo los toma desde una URL pública. Propuesta: una URL firmada y temporal de Supabase Storage en la integración definitiva; mientras tanto, se suben a mano en Canva.
6. **Nuevos campos** `canva_design_id` y `canva_edit_url` en `quote_versions` cuando se integre.
7. Los **textos de la biblioteca**: revisalos y ajustá el tono o el vocabulario que no te convenzan.
