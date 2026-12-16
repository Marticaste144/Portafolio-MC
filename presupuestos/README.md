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

**Lo que no pude verificar en esta sesión:** no tengo el conector de Canva conectado acá, así que **no ejecuté ninguna herramienta de Canva**. Todo lo de la tabla sale de la documentación oficial (diciembre de 2026). La demo no simula a Canva: deja preparado lo que Claude necesita y guarda lo que Canva devuelve. Hay dos puntos que la documentación no aclara y hay que comprobar con tu cuenta (ver §5):
- Cómo se marcan los campos de datos en una Brand Template creada a partir de un PDF importado.
- Si las operaciones de edición permiten eliminar páginas.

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
6. «Copiar consigna Canva» ─────────▶ 7. Autofill de la plantilla MC
                                        (o copia del diseño maestro)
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

**Para dejarla lista en Canva (una sola vez):**
1. En Canva → Marca → Fuentes, subí **Sora** y **Geist** desde `public/fonts/`. Tienen licencia OFL y Canva Pro permite fuentes propias.
2. Subí los dos PDF a Canva: se importan como diseño editable. Uní las páginas en un solo diseño, «MC · Presupuesto maestro».
3. Revisá que las tipografías sean Sora y Geist y que el violeta sea `#7C3AED`.
4. Elegí un camino:
   - **A · Brand Template + Autofill (recomendado).** Publicá el diseño como plantilla de marca y marcá cada `{{campo}}` como campo de datos con el mismo nombre (sin llaves). El marcador del logo va como campo de imagen `logo_cliente`. Anotá el ID de la plantilla.
   - **B · Diseño maestro.** Dejá los `{{campo}}` como texto. Claude copia el diseño y los reemplaza. Anotá el ID del diseño (está en la URL: `canva.com/design/ID/...`).
5. Pegá el ID en el paso «Canva» de la demo.

Los nombres de los campos están en `lib/presupuesto.mjs → camposCanva()`. Por ejemplo: `titulo`, `resumen`, `plan1_nombre`, `plan1_pago_unico`, `plan2_abono`, `incluye` y `notas`.

## 5. Prueba pendiente con tu cuenta (15 minutos)

Hay que hacerla después de conectar Canva, con un presupuesto ficticio:

1. Pedile a Claude: «Listá mis plantillas de marca» (`search-brand-templates`). Confirma que el conector y el plan Pro funcionan.
2. Pegá la consigna Canva de **Barbería Norte** (1 página). Revisá que use Autofill, o la copia del diseño si no hay plantilla.
3. Abrí el enlace de edición: cambiá un texto, agregá y duplicá una página, y subí un logo.
4. Pedile que exporte a PDF y descargalo antes de que pasen 24 horas.
5. Subí el PDF en el paso 3 de la demo, marcalo como enviado y guardá una versión 2.

Anotá cualquier herramienta que falle o pida permisos. Con eso se confirma o se ajusta el camino A o B.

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
2. **Camino A (Autofill) o B (copia del diseño)** para la plantilla. Recomiendo A y dejar B como respaldo. Se define tras la prueba del §5.
3. **Extensión según el contenido, sin máximo de páginas.** `paginas()` estima la altura de cada bloque (calibrada con mediciones en Chrome y con 6 mm de margen) y los acomoda en hojas A4. «Qué incluye» puede seguir en la página siguiente con la marca «(continuación)». El orden es: con 1 plan, propuesta → qué incluye → inversión → condiciones; con varios planes, propuesta → planes → condiciones → comparación. La demo y el e2e miden en el navegador y avisan si algo no entra.
4. **Contacto en el documento:** WhatsApp y correo públicos del perfil en el bloque «¿Avanzamos?».
5. **Logos de clientes:** Canva solo los toma desde una URL pública. Propuesta: una URL firmada y temporal de Supabase Storage en la integración definitiva; mientras tanto, se suben a mano en Canva.
6. **Nuevos campos** `canva_design_id` y `canva_edit_url` en `quote_versions` cuando se integre.
7. Los **textos de la biblioteca**: revisalos y ajustá el tono o el vocabulario que no te convenzan.
