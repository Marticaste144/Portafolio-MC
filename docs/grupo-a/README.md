# Grupo A — Prototipo integral de administración MC.

Continuación de `7f13b8145a18a75b7b69df71bc791b99e53a6cfe` en la rama `feature/admin-grupo-a` y el worktree `C:\Users\caste\OneDrive\Desktop\Portafolio-MC-admin-grupo-a`.

**Vista local:** http://127.0.0.1:5206/admin-preview.html#/inicio?data=demo

## Iniciar

Las dependencias del proyecto ya están instaladas. No se agregaron paquetes.

```powershell
Set-Location 'C:\Users\caste\OneDrive\Desktop\Portafolio-MC-admin-grupo-a'
npm run dev -- --host 127.0.0.1 --port 5206 --strictPort
```

La entrada sigue siendo exclusiva de desarrollo. El build público no importa este prototipo. No se modificaron landing, cotizador, autenticación, Supabase, migraciones, políticas ni infraestructura. No se ejecutaron merges, push o despliegues.

## Correcciones aplicadas

- Encabezado de 47–48 px con tema y campana a la derecha. En móvil se agrega únicamente el disparador necesario para abrir la navegación.
- Se retiraron la flecha superior, breadcrumb, avatar superior, indicador de desarrollo, banners de datos ficticios y barra flotante de escenarios.
- Título de Inicio: **Resumen de actividad**. Tipografía mayor: titulares hasta 36 px, títulos de sección 15–16 px, interfaz de 14–15 px e inputs móviles de 16 px.
- Menú: Inicio; Gestión con Solicitudes, Presupuestos, Clientes y Proyectos; Finanzas con Cobros, Infraestructura y Estadísticas.
- Se eliminaron Gastos, Portafolio y Mi sitio del modelo de navegación y de las rutas admitidas; no hay CMS ni pantallas de preparación.
- Logo original y control de expansión en la parte superior del lateral. Sin «Espacio de trabajo».
- Bloque inferior: avatar MC circular, nombre y rol; segunda fila con Cerrar sesión y engranaje de Configuración. Sin botón de tres puntos ni Configuración dentro del listado del menú.
- Se mantiene vidrio sutil en el lateral; tablas, formularios y fichas priorizan lectura. Tablas se convierten en registros apilados en móvil.

## Pantallas y rutas

| Módulo | Listado / resumen | Vistas secundarias y acciones |
| --- | --- | --- |
| Inicio | `#/inicio` | Indicadores, evolución, pendientes, solicitudes, proyectos, renovaciones y actividad; creación rápida |
| Solicitudes | `#/solicitudes` | `#/solicitudes/r16`, `#/solicitudes/nuevo`, `#/solicitudes/r16/editar`; Resumen, Presupuestos e Historial |
| Presupuestos | `#/presupuestos` | `#/presupuestos/P-0001`, `/editar`, `/vista-previa`, `#/presupuestos/nuevo`; Propuesta, Versiones e Historial |
| Clientes | `#/clientes` | `#/clientes/c1`, `/editar`, `#/clientes/nuevo`; General, Proyectos, Presupuestos, Cobros y abonos, Infraestructura y Actividad |
| Proyectos | `#/proyectos` | `#/proyectos/p3`, `/editar`, `#/proyectos/nuevo`; Resumen, Hitos y tareas, Infraestructura e Historial |
| Cobros | `#/cobros` | `#/cobros/pay47`, `/editar`, `#/cobros/nuevo`; panel de registro de pago, borrador de recordatorio e historial |
| Infraestructura | `#/infraestructura` | `#/infraestructura/res1`, `/editar`, `#/infraestructura/nuevo`; Información, Renovaciones y panel de registro de renovación |
| Estadísticas | `#/estadisticas` | Período, ARS/USD, evolución, distribución por servicio y conversión de solicitudes |
| Configuración | `#/configuracion` | Perfil, Visualización, Notificaciones, Seguridad y Datos locales |

El prefijo de todas las rutas es `http://127.0.0.1:5206/admin-preview.html`. Los enlaces entre registros conservan sus asociaciones. Las rutas inválidas vuelven a Inicio; una ficha inexistente presenta un estado de registro no encontrado.

## Interacciones disponibles

- Buscar, filtrar, paginar y recorrer todos los módulos; pestañas navegables con flechas de teclado.
- Crear y editar solicitudes, clientes, presupuestos, proyectos, cobros y recursos.
- Leer una solicitud sin modificar su estado; archivar con confirmación y recuperar conservando historial.
- Preparar, editar y guardar borradores de contacto o recordatorio. Se recuperan al volver a abrir el contacto; no se abre WhatsApp ni se envía nada.
- Crear propuestas desde solicitudes, reutilizar contenido por rubro, cargar un logo local, comparar alternativas, editar versiones y duplicar en borrador.
- Previsualizar el contenido provisional y descargar un archivo de texto. Ninguna de esas acciones registra el envío.
- Confirmar el envío explícitamente: actualiza el presupuesto y la solicitud asociada.
- Convertir una solicitud en cliente, manteniendo sus presupuestos vinculados y evitando duplicar la ficha al repetir la acción.
- Completar o reabrir hitos; el avance muestra hitos reales completados, no porcentajes inventados.
- Registrar un pago completo: cambia estado, historial, saldo pendiente y métricas de Inicio/Estadísticas. La ficha del cliente refleja el mismo registro.
- Registrar renovaciones: agrega historial, cambia la próxima fecha y actualiza los costos registrados.
- Cambiar período y moneda; ocultar importes también oculta gráfico y distribución económica.
- Cambiar tema, densidad, menú, perfil y preferencias; leer avisos; cerrar únicamente la vista de revisión.
- Restablecer los registros desde Configuración → Datos locales, con confirmación y sin perder preferencias visuales.

## Datos iniciales

| Entidad | Cantidad |
| --- | ---: |
| Clientes | 15 — 14 activos y 1 pausado |
| Solicitudes | 20 — 7 nuevas, 5 con presupuesto enviado, 5 contratadas y 3 archivadas |
| Presupuestos | 18 — 8 borradores, 5 enviados y 5 aceptados |
| Proyectos | 15 — seis etapas representativas |
| Cobros | 54 — julio a diciembre de 2026 |
| Infraestructura | 15 — dominios, hosting, bases, correo y software |

Total: **137 registros principales**, además de hitos, versiones, historial, notificaciones y renovaciones. Fecha de referencia: **15/12/2026**. Los correos terminan en `example.test`; los contactos y enlaces externos son no operativos. No hay datos de clientes reales ni credenciales.

El estado se conserva en `localStorage` bajo `mc-admin-prototype-v2`. Solo admite snapshots de la estructura esperada y relaciones válidas; no utiliza los tokens ni el cliente de Auth. Si el almacenamiento está bloqueado o lleno se informa que los cambios durarán solo esta visita.

## Capturas y documentación

- [Índice de las 64 capturas reales](revision-integral/CAPTURAS.md): nueve módulos en escritorio claro/oscuro; fichas, formularios y versión móvil; menú contraído, menú móvil y notebook de 1366×768.
- [Arquitectura y separación de datos](ARQUITECTURA.md).
- [Reglas provisionales y decisiones para revisión](revision-integral/DECISIONES.md).
- [Skills y revisión visual](REVISION-UI.md).
- [Pruebas, resultados y límites](VALIDACION.md).
- [Archivos de esta revisión](ARCHIVOS.md).

La primera entrega del Grupo A y sus capturas siguen disponibles en el historial del commit `7f13b81` y en `docs/grupo-a/capturas/`. El material de `revision-integral/` corresponde a esta revisión.
