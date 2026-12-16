# Grupo A — Tercera revisión de la administración MC.

Continuación de `185a73a716a26a3b4417ecf692c526b9afbbbd25`, rama `feature/admin-grupo-a`, worktree independiente `C:\Users\caste\OneDrive\Desktop\Portafolio-MC-admin-grupo-a`.

**Preview:** http://127.0.0.1:5206/admin-preview.html#/inicio?data=demo

```powershell
Set-Location 'C:\Users\caste\OneDrive\Desktop\Portafolio-MC-admin-grupo-a'
npm.cmd run dev -- --host 127.0.0.1 --port 5206 --strictPort
```

## Cambios actuales

- Barra única de moneda y privacidad; cotización dentro del desplegable y creación separada.
- Métricas reutilizables con geometría violeta, vidrio sutil, números de 30–34 px y blanco puro en oscuro; efectos de hover mediante capas de opacidad y transformaciones.
- Inicio con distribución aproximada 65/35, sin resumen económico duplicado: Cobros a la izquierda; Solicitudes y Propuestas a la derecha. En las tres resoluciones de escritorio solicitadas entra sin scroll con los datos iniciales.
- Modales de ficha de 870 px y formularios simples de 520 px, con altura según contenido. Registrar pago muestra contexto compacto cuando se abre desde un cobro.
- Fechas completas DD/MM/AAAA; calendario y selector de período propios, en español, con zona `America/Argentina/Buenos_Aires`. Validaciones traducidas incluso con el navegador configurado en inglés.
- Estados compartidos con punto circular, borde y fondos translúcidos; colores semánticos en ambos temas.
- Clientes con cuatro solapas: Información, Servicios, Pagos y Presupuestos. Notas editables, condiciones dentro de Servicios y pagos mensuales expandibles separados de los adicionales.
- Lápiz independiente para programar el abono: importe, mes/año y confirmación. Conserva importes históricos y muestra los cambios futuros.
- Cobros prioriza vencidos y parciales, usa acciones con iconos y conserva pagos, WhatsApp, comprobantes y anulaciones auditadas.
- Estadísticas muestra ingresos cobrados, abonos mensuales, clientes activos y nuevos clientes. Gráficos de ingresos y servicios; actividad comercial con conversión real. Costos y ganancia dejaron de mostrarse; los registros internos permanecen.
- Notificaciones en desplegable de 410 px, con filtros, lectura, navegación, tiempo transcurrido, cierre exterior/Escape y adaptación móvil.

Menú conservado: Inicio; Gestión → Solicitudes, Presupuestos, Clientes; Finanzas → Cobros, Estadísticas. Configuración sigue en el engranaje inferior.

## Datos y alcance

Se conservan 15 clientes, 20 solicitudes, 18 presupuestos, 15 seguimientos de servicio, 61 abonos, 52 pagos y 15 recursos internos. La fecha del escenario es 15/12/2026; los recordatorios y períodos en curso usan la fecha argentina actual donde corresponde. Persistencia compatible con `mc-admin-prototype-v3`, sin borrar cambios previos ni datos históricos.

No se agregaron dependencias ni servicios. No se modificaron landing, cotizador, autenticación, Supabase o Grupo C. El PDF sigue siendo provisional; no se implementa el diseño maestro ni una integración con Canva. Sin push, merge o deploy.

## Evidencia y documentación

- [96 capturas actualizadas](revision-3/CAPTURAS.md).
- [Decisiones y reglas pendientes](revision-3/DECISIONES.md).
- [Build, lint, pruebas y fallos heredados](VALIDACION.md).
- [Skills, hallazgos y revisión del movimiento](REVISION-UI.md).
- [Arquitectura](ARQUITECTURA.md) y [archivos principales](ARCHIVOS.md).

Las carpetas `revision-2/`, `revision-integral/` y las capturas iniciales conservan el historial visual anterior.
