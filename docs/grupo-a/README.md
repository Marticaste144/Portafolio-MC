# Grupo A — Segunda revisión de la administración MC.

Versión actual sobre `fa305b9c2ee36f4162d352fe115d17cc7d7fadd7`, en `feature/admin-grupo-a`.

**Revisar:** http://127.0.0.1:5206/admin-preview.html#/inicio?data=demo

```powershell
Set-Location 'C:\Users\caste\OneDrive\Desktop\Portafolio-MC-admin-grupo-a'
npm.cmd run dev -- --host 127.0.0.1 --port 5206 --strictPort
```

No se agregaron dependencias, APIs ni servicios. La preview sigue limitada a desarrollo y sus datos quedan fuera del build público. No se modificaron landing, cotizador, autenticación real, Supabase ni el trabajo de Claude. Sin push, merge o deploy.

## Recorrido actual

| Vista | Contenido y operaciones |
| --- | --- |
| Inicio | Cuatro métricas, cobros del mes con pagos parciales/vencidos/al día, registro de pagos, recordatorios, solicitudes y propuestas |
| Solicitudes | Activas/Contratadas/Archivadas; búsqueda, filtros, lectura independiente; ficha modal, alta/edición, presupuesto, contratación y archivo/reapertura |
| Presupuestos | Tabla compacta, preview modal provisional, PDF válido, alta/edición, duplicación, versiones, envío explícito, aceptación y archivo |
| Clientes | Iniciales/logo, contacto, abono y vencimiento; ficha con Datos, Servicios, Condiciones, Pagos, Presupuestos, Notas e Historial |
| Cobros | Generación mensual por cliente/período, pagos parciales y adicionales, saldos, comprobantes de ejemplo y anulación con motivo |
| Estadísticas | Ingresos recibidos, costos propios, resultado estimado y abonos activos; barras 3/6/12 meses, donut, clientes y detalle de movimientos |
| Configuración | Perfil, visualización, notificaciones, plantillas de WhatsApp, seguridad representativa y restauración local |

Proyectos e Infraestructura dejaron de ser módulos. El seguimiento de servicios se conserva dentro de Clientes; los costos permanecen como datos internos para Estadísticas. Tampoco existen Gastos, Portafolio ni CMS.

Los detalles se abren como modales sobre el listado. Los enlaces directos, por ejemplo `#/solicitudes/r16`, `#/clientes/c1`, `#/presupuestos/P-0001` y `#/cobros/sub-c6-2026-12`, abren ese mismo sistema modal. Cerrar conserva la búsqueda y paginación de la lista montada. Los formularios nuevos admiten enlaces `#/solicitudes/nuevo`, `#/presupuestos/nuevo` y `#/clientes/nuevo`.

## Datos iniciales

15 clientes (14 activos), 20 solicitudes, 18 presupuestos, 15 seguimientos de servicio, **61 abonos y 52 pagos** relacionados, más 15 recursos internos con costos históricos. Las altas escalonadas aportan historia económica desde mayo de 2026. La fecha del escenario es 15/12/2026. Los recordatorios usan la fecha real de Argentina, independientemente de esa fecha de referencia.

Todos los ingresos, propuestas y abonos se registran en ARS. USD convierte la visualización de los mismos registros; no filtra ni reescribe sus importes. Los costos originalmente en USD conservan su moneda.

Persistencia nueva: `mc-admin-prototype-v3`. La copia anterior `v2` queda intacta y no se migra automáticamente. Restablecer desde Configuración → Datos locales repone exclusivamente el conjunto actual y conserva las preferencias visuales.

## Documentación de esta entrega

- [Decisiones y reglas provisionales](revision-2/DECISIONES.md).
- [Capturas nuevas: 72 imágenes](revision-2/CAPTURAS.md).
- [Arquitectura y componentes](ARQUITECTURA.md).
- [Validación y fallos heredados](VALIDACION.md).
- [Skills y revisión visual](REVISION-UI.md).
- [Archivos principales](ARCHIVOS.md).

El material de `revision-integral/` y las capturas iniciales son históricos. Sus cantidades, módulos y comportamientos corresponden a la versión anterior.
