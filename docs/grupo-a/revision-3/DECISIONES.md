# Decisiones — tercera revisión

## Diseño y componentes

Se conserva la identidad MC., los temas, fuentes y componentes base del laboratorio. Los cambios están en el administrador DEV. `Stat` se reutiliza en Inicio, Cobros y Estadísticas; el vidrio, círculos concéntricos, reflejos y elevación comparten un único estilo. La sombra de hover es una capa de opacidad con sombra estática; no se anima `box-shadow`. Los importes extremos envuelven el texto conservando su valor completo.

El desplegable de moneda reúne ARS/USD, referencia ficticia, fuente, fecha y actualización. El ojo está en el mismo contenedor, separado por una línea. No se cambió la conversión ni la moneda original de los registros. Sigue pendiente la cotización productiva y su fuente; no se eligió MEP, blue ni otra variante.

Las fichas usan 870 px y los formularios simples 520 px, con alto intrínseco y máximo disponible. En móvil las fichas ocupan pantalla completa y los formularios simples conservan un tamaño natural con scroll interno solo cuando hace falta. Se mantiene Escape, foco contenido/restaurado, bloqueo del fondo y descarte de cambios.

## Español y fechas

`locale.ts` fija `es-AR`, zona Buenos Aires, fechas DD/MM/AAAA y tiempo relativo. `Fields.tsx` ofrece un calendario y selector de mes en español, independientes del idioma nativo del navegador. Los desplegables usan la capa nativa Popover para evitar recortes dentro de los modales y cerrar con Escape o clic exterior. Los días admiten teclado con flechas.

Las validaciones visibles de los formularios se traducen. La selección de imágenes muestra etiquetas españolas; el diálogo externo del sistema operativo mantiene el idioma del sistema. No se modifica ningún componente compartido de la landing para lograrlo.

## Clientes y auditoría

Las cuatro solapas son Información, Servicios, Pagos y Presupuestos. Condiciones se integra en Servicios; notas se editan dentro de Información. No hay una solapa de Historial del cliente, pero sus eventos y los de cobros, solicitudes y propuestas permanecen en el estado. El detalle del cobro conserva una consulta de auditoría desplegable.

La ficha muestra avatar/logo con alternativa, contacto, estado, abono y vencimiento conocido. El vencimiento usa la primera obligación pendiente registrada; cuando no hay, indica Al día. Los períodos futuros se generan al consultarlos en Cobros.

Pagos ofrece selector de año y un libro por mes: abono, pagado, saldo y estado. Expandir muestra recibos, fecha, medio y comprobantes. Los adicionales se presentan aparte. `ReceiptList` comparte el mismo flujo de anulación con motivo y confirmación que Cobros; no se duplicó esa lógica.

## Programación de abonos

`client.schedule` es una acción local separada de la edición de datos personales/comerciales. Cambiar nombre, localidad, URL, notas o condiciones no modifica los términos de facturación.

El nuevo abono se registra con una vigencia mensual. Se admiten varias fechas futuras y se conserva su orden; reemplazar una programación del mismo mes no duplica el término. Los abonos futuros ya generados sin movimientos se recalculan según el término vigente de cada mes; los anteriores no cambian. La generación sigue siendo única por cliente/período.

**Decisión provisional pendiente de aprobación:** no habilitar cambios del mes en curso. Solo se permite programar desde el mes siguiente a la fecha del escenario. No se decidió prorrateo, retroactividad ni modificación de obligaciones corrientes.

Si existen pagos, pagos parciales o anulaciones desde la vigencia elegida, se rechaza la operación y se solicita elegir una fecha posterior. Se conserva todo el historial económico; no se omiten excepciones silenciosamente ni se reescriben recibos. La confirmación del formulario es obligatoria.

## Estadísticas y conversión

Las cuatro cards actuales son ingresos efectivamente cobrados, abonos mensuales contratados, clientes activos y nuevos clientes. Abonos mensuales no se identifica como dinero recibido. Costos, resultado y movimientos económicos se retiraron por completo de esta pantalla; los 15 recursos y su historia permanecen internos y sin interfaz nueva.

`incomeInsights` e `incomeSeries` no dependen de costos. Los ingresos excluyen pagos anulados y se atribuyen por fecha de pago. El mes en curso usa el mismo día de corte en el mes anterior. No se muestran porcentajes cuando la base previa no permite calcularlos.

Conversión comercial = solicitudes recibidas en el período, efectivamente contratadas y con cliente válido / solicitudes recibidas en ese período. Se aplica el corte del mes actual. Una solicitud leída, un borrador, la descarga de PDF o abrir WhatsApp no cuenta como contratación.

El donut por servicio mantiene la asignación única de cada pago; una categoría combinada no duplica ingresos. Importes, leyendas y tooltips usan la visualización ARS/USD y respetan el ojo de privacidad.

## Notificaciones

Se muestran únicamente los avisos de `data.notices`; no se mezcla el historial global. Leer un aviso persiste en la preferencia existente, y seleccionarlo marca lectura y abre su entidad. Todas/Sin leer, marcar todas, vacío, Escape y clic exterior están cubiertos. El desplegable no bloquea el scroll de la página.

## Límites

Todo es local y ficticio. Se conserva la separación entre el prototipo y los servicios productivos. No se agregaron contratos de servidor, autenticación, migraciones ni integraciones. El punto documental provisional sigue sin intervenir el Grupo C; el diseño maestro e integración real requieren la aprobación posterior de la usuaria.
