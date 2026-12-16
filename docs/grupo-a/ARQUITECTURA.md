# Arquitectura — tercera revisión del Grupo A

La entrada `admin-preview.html` sigue protegida por `import.meta.env.DEV`. `PreviewApp` compone tema, movimiento, privacidad, conversión y el workspace con store local. El build publicado no importa la aplicación administrativa ni sus datos.

## Componentes compartidos

| Archivo | Responsabilidad |
| --- | --- |
| `components.tsx` | Panel, encabezado, métricas con geometría compartida, importes, iconos y tablas |
| `Popover.tsx` | Capa nativa para moneda, notificaciones, meses y calendario; posición ajustada al viewport |
| `Fields.tsx` | Campos reutilizados, selector de mes, calendario español y carga local de imagen |
| `locale.ts` | Español argentino, DD/MM/AAAA, fechas relativas y validaciones visibles |
| `Modal.tsx` | Fichas/formularios con tamaño según contenido, foco, Escape, scroll y descarte |
| `Notifications.tsx` | Avisos compactos, lectura y filtros, navegación y estado vacío |
| `workspace-ui.tsx` | Estados semánticos, colecciones, pestañas, formularios, contacto y confirmaciones |
| `payment-ui.tsx` | Registro contextual/general, recibos, anulaciones y recordatorios compartidos |
| `modules/ServiceFollowUp.tsx` | Seguimiento y mantenimiento centralizado en Clientes |
| `client-model.ts` | Validación de programaciones, términos futuros y libro mensual de abonos |
| `insights.ts` | Indicadores y series de ingresos/comerciales independientes de los costos |

`types.ts`, `demo.ts`, `store.ts`, `billing.ts`, `dates.ts` y `model.ts` conservan el límite de datos ficticios y operaciones puras. Los módulos solo presentan ese estado compartido. El registro económico sigue separado en obligaciones (`Charge`) y pagos (`Receipt`); anular conserva el recibo.

`client.info` modifica datos generales sin modificar importes o términos. `client.schedule` registra vigencias futuras y recalcula únicamente obligaciones sin movimientos. `period.ensure` mantiene la unicidad cliente/período. Los servicios por `clientId` siguen dentro de Clientes; los recursos internos no tienen ruta de administración.

## Presentación

`admin.css` y `prototype.css` son las primitivas heredadas; `revision.css` conserva la segunda revisión y `revision3.css` aplica la nueva presentación de forma scoped. No se modificaron tokens, fuentes, componentes ni rutas públicos. Las interacciones frecuentes son inmediatas; movimiento de entrada/hover usa transformaciones y opacidad, reducción de movimiento y control por modalidad de teclado.

## Persistencia

Se conserva `mc-admin-prototype-v3` y la preferencia `mc-admin-v3-display`. Localidad y URL son campos opcionales compatibles con snapshots existentes. No hay migración destructiva, borrado de registros ni llamadas remotas. Restablecer desde Configuración usa la misma fábrica sin tocar sesión ni otras claves.

La futura integración deberá sustituir este adaptador de datos local y respetar los permisos reales. Las acciones de demostración no constituyen contratos productivos del Grupo B o C.
