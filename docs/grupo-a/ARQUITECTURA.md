# Arquitectura — segunda revisión del Grupo A

`admin-preview.html` → `preview.tsx` (guard DEV) → `PreviewApp` → providers de tema/movimiento/privacidad/conversión → `AdminWorkspace` → `StoreProvider` local → seis módulos y Configuración. La aplicación pública no importa esta entrada.

## Separación de responsabilidades

| Archivo | Responsabilidad |
| --- | --- |
| `types.ts` | Tipos de cliente, solicitud, propuesta, servicio, obligación, pago y costo interno |
| `demo.ts` | Fábrica única de datos relacionados y escenarios de prueba |
| `store.ts` | Reducer puro, IDs, validación de snapshots, altas/cambios, auditoría y restablecimiento |
| `billing.ts` | Vigencias, generación mensual idempotente, saldos, estados, ingresos y validación de pagos |
| `dates.ts` | Fecha argentina, períodos y plantillas de recordatorio |
| `model.ts` | Rutas admitidas, formatos, búsqueda, agregaciones, distribución y conversión pura |
| `exchangeContext.ts` / `exchange.tsx` | Preferencia global, referencia local y controles de visualización |
| `document.ts` | PDF provisional válido, descarga y contenido representativo reemplazable |
| `Modal.tsx` | Diálogo compartido, foco, Escape, scroll y descarte de cambios |
| `components.tsx` | Encabezados, paneles, indicadores, Money, tablas, iconos locales y panel lateral |
| `workspace-ui.tsx` | Búsqueda/filtros/colecciones, pestañas, formularios, confirmación y contacto |
| `payment-ui.tsx` | Registro de pagos, detalle, anulación y recordatorios reutilizados por Inicio/Clientes/Cobros |
| `modules/QuoteForm.tsx` | Formulario reutilizado por presupuestos y solicitudes |
| `modules/Requests.tsx` | Activas/Contratadas/Archivadas y operaciones en modales |
| `modules/Quotes.tsx` | Listado, preview, edición, versiones y confirmación de envío |
| `modules/Clients.tsx` | Ficha y seguimiento de servicio; condiciones, pagos y propuestas relacionados |
| `modules/Payments.tsx` | Período, filtros, obligaciones y métricas de cobranza |
| `modules/Statistics.tsx` | Gráficos interactivos accesibles y detalle de movimientos |
| `modules/Settings.tsx` | Perfil, preferencias, plantillas, seguridad representativa y reset |
| `revision.css` | Ajustes visuales de esta revisión sobre las primitivas administrativas existentes |

Se reutilizan los componentes y tokens del laboratorio sin modificarlos. Los SVG de engranaje y edición se resuelven dentro del administrador. No hay dependencias nuevas ni servicios remotos.

## Relaciones y cálculos

Solicitudes ↔ propuestas ↔ clientes. Cliente → condiciones por vigencia → abonos únicos por período → pagos conservados, incluso anulados. Los seguimientos de servicio permanecen por `clientId` dentro de Clientes. Los costos internos conservan responsable, moneda e historial para las estadísticas; no tienen ruta de gestión.

`Money` aplica una sola conversión global y la privacidad. La moneda es presentación; no participa como filtro de colecciones. Los gráficos y sus ayudas/alternativas respetan esa misma preferencia y la ocultación de importes.

## Persistencia y límites

`mc-admin-prototype-v3` almacena solo registros del prototipo; `mc-admin-v3-display` guarda la moneda de visualización. Las claves anteriores no se borran. Restablecer usa `fixture()` y no llama `localStorage.clear()`. Los escenarios de carga/error/vacío/extremos no pisan la copia normal. Si falla el almacenamiento, se informa que los cambios durarán la visita.

Las rutas eliminadas resuelven Inicio; no quedan módulos, accesos ni contratos productivos para Proyectos/Infraestructura. El historial `revision-integral/` documenta la versión anterior.

La integración futura deberá sustituir este adaptador de demostración y respetar los permisos/autenticación que defina el trabajo real. Los dispatches locales no constituyen un contrato de API ni una política de seguridad. La preview y sus datos deben permanecer fuera de producción.
