---
name: presupuesto-canva
description: Arma en Canva un presupuesto de MC. que la demo de presupuestos dejó preparado (paquete local), con Autofill sobre el diseño maestro, lo reacomoda según el contenido, pide aprobación, exporta a PDF y registra la versión en la demo. Usar cuando Martina escribe /presupuesto-canva MC-AAAA-NNNN.
---

# Presupuesto en Canva (prueba de concepto · Grupo C)

Argumento: el número del presupuesto (`MC-AAAA-NNNN`). Requiere la demo corriendo (`node presupuestos/demo/server.mjs 5190`) y el conector de Canva activo en esta sesión. Si las herramientas de Canva no están disponibles, decilo y pará: no simules resultados.

## Reglas
- **Nunca modifiques diseños existentes.** El maestro (`DAHd25TFawY` o el ID del paquete) solo se lee: Autofill siempre sin `update_in_place`. No toques diseños que no hayas creado en esta ejecución.
- No inventes contenido ni importes: todo sale del paquete.
- No exportes ni registres nada hasta que Martina apruebe la vista previa.
- Sin costos: solo herramientas del conector de Canva incluidas en Canva Pro.

## Pasos
1. Leé el paquete: `curl -s http://127.0.0.1:5190/api/paquetes/<NUMERO>`. Trae `presupuesto`, `paginas` (estructura calculada para A4), `campos` (datos de Autofill), `consigna` y `canva` (IDs).
2. Seguí la `consigna` del paquete. Es la misma que muestra la demo:
   - Autofill sobre el diseño maestro.
   - Reacomodo con una transacción de edición. Altos reales: si el contenido no entra en una hoja A4, agregá páginas siguiendo `paginas`. No superpongas bloques ni cortes textos.
   - Negritas.
3. **Logo** (si `presupuesto.cliente.logo` es un `data:` URL): guardalo en un archivo temporal, subilo de forma privada con `create-upload-url` + POST del archivo (el mismo mecanismo que se usó con el PDF maestro) y colocá el asset en el recuadro del logo en lugar de `logo_texto`. Si la subida falla, dejá el nombre del negocio y avisá.
4. Mostrá la vista previa (miniatura de cada página) y el enlace de edición. **Esperá la aprobación.**
5. Con la aprobación: `export-design` en PDF A4. Descargá el archivo con `curl -L -o presupuestos/salida/canva/<NUMERO>-<designId>.pdf "<url>"` (el enlace vence).
6. Registrá la versión:
   ```bash
   node presupuestos/scripts/registrar-version.mjs <NUMERO> presupuestos/salida/canva/<NUMERO>-<designId>.pdf --edit-url "<enlace de edición>" --design-id <designId> --nota "<resumen de cambios>"
   ```
7. Respondé con: enlace de edición, ID del diseño, versión registrada y cualquier ajuste manual que haya quedado pendiente.
