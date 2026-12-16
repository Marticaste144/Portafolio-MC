# Decisiones — segunda revisión

## Datos y aislamiento

La entrada administrativa es DEV y tiene un store local independiente. `StoreProvider` lee solamente `mc-admin-prototype-v3`; valida versión y referencias antes de usar un snapshot. El escenario inicial mantiene importes propios en ARS. No se reinterpretan ni convierten registros guardados de la versión 2: su clave permanece sin modificaciones. Los escenarios empty/one/worst/many/loading/error tampoco sobreescriben la copia normal.

Datos: 15 clientes, 20 solicitudes (7 nuevas, 5 enviadas, 5 contratadas, 3 archivadas), 18 propuestas, 15 seguimientos dentro de clientes, 61 abonos y 52 pagos de varios meses, 15 recursos internos. Correos `.test`, enlaces `.example.test` y contactos no operativos.

## Moneda

ARS es la visualización inicial. La preferencia se conserva entre módulos y recargas. Una referencia local de **1 USD = 1.250 ARS** convierte cards, tablas, detalles y gráficos. La fórmula se centraliza en `convertDisplay`; los importes registrados permanecen intactos. Los formularios económicos indican explícitamente ARS como moneda de registro.

El detalle ⓘ muestra que la referencia es ficticia, su fuente local y fecha; permite actualizarla con estados de carga/error y conservar el último valor disponible. `?fx=stale` antes del hash representa desactualización; `?fx=error` permite probar un intento de actualización fallido. No se consulta ninguna API.

**Pendiente de aprobación:** tipo de dólar, fuente gratuita definitiva, política de actualización, referencia histórica y tratamiento de diferencias cambiarias. No se seleccionó MEP, blue ni otra cotización productiva.

## Solicitudes y presupuestos

Abrir solo marca lectura. Borrador, edición, duplicación, preview y descarga no registran envío. Solo la confirmación expresa pasa una solicitud activa a Presupuesto enviado. Contratar vincula por ID o por nombre de negocio coincidente, conserva historial, enlaza propuestas y evita repetir el alta. La comparación textual de negocio es una protección provisional; no constituye una regla definitiva de identidad.

Las contratadas salen de Activas. Archivar conserva estado anterior e historial; recuperar lo restituye. Los cuatro estados comerciales siguen siendo Nueva, Presupuesto enviado, Contratada y Archivada.

La tabla de presupuestos prioriza negocio/ID, fecha, estado y acciones. La vista previa es representativa. La descarga produce un PDF 1.4 válido con objetos, stream, tabla xref y offsets exactos; texto simplificado y una página. No es el diseño maestro del documento, no incorpora un editor visual y no integra Claude o Canva. `document.ts` es el límite provisional que podrá reemplazarse por la integración futura después de aprobarla.

## Cobros

- `Charge` representa la obligación; `Receipt` representa el dinero recibido. Los abonos se generan desde los términos y vigencia de cada cliente, una sola vez por cliente/período.
- Los importes y el día de vencimiento quedan registrados en el abono. Se admite pago parcial, completar saldo y pagos adicionales con concepto separado. No se admite sobrepago del abono.
- Anular requiere motivo y confirmación. El recibo permanece con `voidedAt` y `voidReason`; se excluye de ingresos y vuelve a aumentar el saldo.
- Inicio, ficha, Cobros y Estadísticas leen el mismo estado. Los pagos repetidos con el mismo ID no se agregan dos veces.
- Los cambios de abono tienen período de vigencia. Un período con pagos o anulaciones conserva su importe; el formulario solicita elegir un período futuro. Los abonos ya generados sin movimientos pueden actualizarse desde esa vigencia.
- Los costos no tienen interfaz de carga ni módulo nuevo. Solo se conservan internamente para representar Estadísticas.

**Provisional para revisión:** abono completo por mes de alta, sin prorrateo; vencimiento del día 5 por defecto (editable entre 1 y 28); pausa desde el período seleccionado, sin borrar deudas anteriores; no hay saldo a favor, distribución automática entre períodos ni reglas contables definitivas. El detalle conserva movimientos de conceptos adicionales anulados y permite volver a registrarlos sobre la misma obligación.

## Recordatorios

Plantillas exactamente basadas en los textos solicitados: días 1–5, 6–10 y desde el 11. `America/Argentina/Buenos_Aires` determina el día actual y se inserta el primer nombre de la persona de contacto. Pueden editarse antes de abrir WhatsApp. Configuración permite editar, previsualizar, guardar y restaurar los tres textos con `[nombre]`.

En esta preview `https://wa.me/?text=...` **no lleva número destinatario**. La apertura requiere una acción manual y no envía nada. Se registra separadamente de la confirmación manual de envío y se muestra la última confirmación. Los abonos saldados no ofrecen recordatorios de deuda. Las pruebas interceptan la ventana externa; no contactan a ningún número.

## Estadísticas

Ingresos = suma de pagos vigentes por fecha de recepción, no por mes del abono. Cobros esperados/pendientes = obligaciones y saldos del período seleccionado. Esas magnitudes pueden diferir si se paga un mes atrasado.

Costos = renovaciones internas registradas a cargo propio; se excluyen los abonados directamente por clientes. Las entradas USD conservan su original y se expresan en ARS con la referencia ficticia antes de convertir la visualización. La ausencia de registros se muestra como “sin costos registrados”, distinta de registros por valor cero.

Resultado = ingresos recibidos − costos registrados. Es una estimación de gestión, no ganancia contable definitiva. Abonos activos = suma mensual de condiciones vigentes de clientes activos en el período; no se presenta como dinero cobrado.

La comparación del mes en curso usa el mismo día de corte del mes anterior. Un período completo se compara completo. Si la base anterior es cero o no existe, no se muestra un porcentaje. Los gráficos de varios meses usan importes mensuales y el corte del mes actual. El donut asigna cada recibo una sola vez al servicio del cliente; un servicio combinado queda como una categoría combinada, sin distribuir arbitrariamente su importe.

Conversión comercial = contratadas de la cohorte de solicitudes recibidas en el período / total de esa cohorte. No se inventan renovaciones/continuidades sin un evento que las permita calcular. El detalle de movimientos es modal, no otro módulo.

## Modales, diseño y navegación

Mismo sistema para fichas, formularios y confirmaciones: encabezado, cuerpo con scroll y pie visible. Ventanas amplias para entidades, pequeñas para confirmaciones/contacto; pantalla completa en móvil. Escape, contención y restauración del foco, scroll de fondo bloqueado y confirmación al cerrar formularios modificados. Las listas siguen montadas para conservar contexto.

Cuatro métricas en fila en escritorio; dos columnas en móvil. Vidrio discreto, borde delicado, elevación al hover en puntero fino y sin cursor de botón para cards informativas. No se agregan barras de recaudación. Navegación y cambios de filtros son inmediatos. Movimiento reducido elimina transiciones y desplazamientos.

**Pendiente:** interfaz de carga de costos, integración documental real y reglas comerciales/productivas. Nada de esta revisión autoriza avanzar a los siguientes grupos.
