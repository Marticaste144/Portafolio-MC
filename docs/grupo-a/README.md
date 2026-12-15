# MC. — Grupo A · Administración privada

Implementación navegable del Bloque 6 para revisión. Toda la información comercial es ficticia. No hay servicios remotos, cambios de autenticación ni guardado de clientes, presupuestos, pagos o gastos.

## Entrega e aislamiento

| Dato | Valor |
| --- | --- |
| Rama | `feature/admin-grupo-a` |
| Worktree | `C:\Users\caste\OneDrive\Desktop\Portafolio-MC-admin-grupo-a` |
| Base verificada | `d4efbbf89b9749f194ae77e204c57298e9beeb18` — Bloque 5 |
| Commit final | El commit que contiene esta entrega; obtener con `git rev-parse HEAD` en este worktree. Su hash se informa en la respuesta de entrega. |
| Vista de desarrollo | http://127.0.0.1:5206/admin-preview.html#/inicio?data=demo |
| Componentes | http://127.0.0.1:5206/admin-preview.html#/componentes |
| Estado de integración | Pendiente de revisión y aprobación. No se integró con Claude. |

Antes de escribir se verificaron repositorio, ramas, worktrees y contenido de la base. Existía un único worktree, en `Portafolio-MC`, con cambios de Claude sin confirmar. La nueva rama parte exclusivamente del commit estable; no se copiaron archivos modificados, variables de entorno ni datos locales del otro directorio. Los puertos se inspeccionaron con `netstat`: se reservaron 5206 para esta vista y 5207 para las regresiones. No se ejecutaron stash, reset, checkout, clean, push, merge ni despliegues.

Todos los archivos de esta entrega son nuevos. Ningún archivo preexistente del proyecto fue modificado. El directorio de Claude solo se inspeccionó en lectura y Git registró el nuevo worktree y la nueva rama.

## Iniciar y revisar

```powershell
Set-Location 'C:\Users\caste\OneDrive\Desktop\Portafolio-MC-admin-grupo-a'
npm ci --offline --no-audit --no-fund
npm run dev -- --host 127.0.0.1 --port 5206 --strictPort
```

Las dependencias ya están instaladas desde la caché local. Para volver a iniciar solo hace falta el último comando. No se agregaron dependencias ni recursos remotos.

Abrir http://127.0.0.1:5206/admin-preview.html#/inicio?data=demo. Usar la flecha del encabezado para contraer el menú en escritorio y el botón de menú en móvil. La barra inferior es una herramienta de revisión exclusiva de desarrollo: cambia entre Demo, Extremos, Vacío, Un registro, 1.000 filas, Carga y Error; su selección se conserva en la URL.

La entrada `admin-preview.html` no forma parte del build de producción. `preview.tsx` verifica además `import.meta.env.DEV` antes de importar la aplicación. Incluso si alguien compila esa entrada explícitamente, el contenido demo se elimina y aparece un mensaje de indisponibilidad. Esto no agrega una ruta de acceso a datos ni sustituye la ruta protegida existente. El laboratorio anterior `/#/lab/admin` permanece intacto; para revisar este trabajo se usa la dirección de esta entrega.

## Funcionalidades implementadas

- Navegación agrupada en Principal, Gestión, Finanzas y Mi sitio, con sección activa, historial y enlaces reales dentro de la vista. Once destinos más una biblioteca de componentes.
- Menú lateral fijo y contraíble, preferencias persistentes, tooltips con mouse y teclado y navegación móvil modal con fondo inerte, ciclo de foco, Escape y devolución del foco.
- Encabezado compacto con contexto de sección, cambio de tema, notificaciones y perfil.
- Dashboard: cobrado, pendiente de cobro, clientes activos y solicitudes nuevas. Ingresos, gastos y resultado se calculan desde movimientos por moneda y fecha de corte. Nunca se suman ARS y USD.
- Privacidad global de importes persistente. Oculta indicadores monetarios, vencimientos, gráfico y tabla de valores, sin convertirlos en ceros. Los valores ocultos tienen nombre accesible.
- Evolución de seis meses, con leyenda y tabla de datos accesible. No hay porcentajes ni avances inventados.
- Solicitudes con nombre, rubro, solución, fecha y estado. Búsqueda sin distinción de tildes, filtro de estado, ordenamiento, menú por registro, detalle lateral y paginación de cuatro registros.
- Resúmenes de proyectos, próxima tarea, presupuestos sin respuesta y vencimientos de abonos, dominios, infraestructura y herramientas. Vencidos diferenciados por texto y color; sin reglas automáticas de mora.
- Centro de notificaciones con seis categorías, fechas, leídas/no leídas, lectura individual y global, filtro de no leídas, destinos y estados vacíos. La lectura de registros demo se guarda en este navegador.
- Menú de cinco accesos rápidos. Cada acción abre un panel que identifica el grupo pendiente; nunca simula guardar datos.
- Configuración local de tema claro/oscuro/sistema, privacidad, densidad, menú contraído, moneda inicial e indicador de notificaciones. Perfil, contacto y seguridad identificados como integración pendiente.
- Formularios de ejemplo, confirmaciones, paneles laterales, mensajes de éxito, estados vacíos, de carga y de error recuperable.
- Microinteracciones breves; navegación y cambios de distribución inmediatos. Movimiento reducido y teclado desactivan movimiento administrativo. Datos y preferencias se separan de los componentes.

No se agregó un buscador global sin funcionalidad ni una actividad reciente que duplique el dashboard. Los accesos rápidos están concentrados en un único menú.

## Componentes administrativos

| Componente | Uso |
| --- | --- |
| `PageHeader`, `Panel` | Jerarquía de páginas y secciones operativas |
| `Navigation`, `IconButton`, `AdminSegmented` | Navegación, acciones compactas y selección con teclado |
| `Stat`, `Money` | Indicadores y dinero explícito por moneda, sin truncar cifras |
| `DataTable<T>`, `TableColumn<T>`, `Pagination` | Base tipada de tabla, presentación móvil, ordenamiento y paginación |
| `RequestsTable` | Composición reutilizable de búsqueda, filtros, acciones y tabla |
| `EconomicChart` | Evolución compacta y alternativa tabular |
| `Drawer` | Panel lateral modal, foco contenido y restaurado, fondo inerte |
| `MoneyField`, `Confirmation` | Importe/moneda y confirmación de ejemplo |
| `usePreference` | Preferencias tipadas con persistencia opcional y aviso de indisponibilidad |
| Reutilizados de `src/lab/ui` | Logo original, Button, SearchField, AmountVisibilityProvider, AmountToggle, Badge, EmptyState, ErrorState, Skeleton, TextField —también fecha nativa—, TextArea, SelectField, Checkbox, Menu y Dialog |
| Reutilizados de `src/lab` | Tokens B, fuentes locales Sora/Geist, materiales Liquid Glass y ThemeProvider |

## Capturas reales

Generadas con el Chrome instalado, datos ficticios y Playwright; no son imágenes generadas ni maquetas. Las capturas largas incluyen scroll natural; la herramienta inferior de revisión es flotante y puede aparecer sobre el contenido capturado.

- [Dashboard claro, menú expandido](capturas/dashboard-claro-expandido.png)
- [Dashboard oscuro, menú expandido](capturas/dashboard-oscuro-expandido.png)
- [Dashboard claro, menú contraído](capturas/dashboard-claro-contraido.png)
- [Notebook 1280 × 640](capturas/notebook-1280x640.png)
- [Móvil claro](capturas/movil-claro.png)
- [Móvil oscuro](capturas/movil-oscuro.png)
- [Menú móvil](capturas/movil-menu.png)
- [Notificaciones](capturas/notificaciones.png)
- [Datos extremos a 320 px](capturas/extremos-320px.png)
- [Configuración](capturas/configuracion.png)
- [Biblioteca de componentes](capturas/componentes.png)
- [Tabla de evolución en 320 px](capturas/datos-grafico-320px.png)
- [Contenido ampliado al 200 %](capturas/zoom-200.png)

## Pendiente por alcance

| Grupo | Funcionalidades futuras |
| --- | --- |
| B | Gestión real de solicitudes, clientes y proyectos |
| C | Generador con plantilla maestra aprobada, versiones y PDF; sin decisiones de precios o contratos |
| D | Registro de cobros/gastos, infraestructura, estadísticas y vencimientos reales |
| E | Gestión del contenido público |
| Integración final | Montaje bajo autenticación y autorización existentes; adaptador real, perfil y cierre de sesión |

No hay edición real de perfil, correo, contraseña ni permisos. No se implementaron notificaciones externas, automatizaciones, migraciones, políticas, tareas programadas ni servicios compartidos.

## Decisiones para tu revisión

1. Aprobar el lenguaje Titanio/Grafito compacto, con vidrio contenido en la navegación y superficies más planas en tareas operativas.
2. Aprobar la agrupación propuesta y «Infraestructura» como destino de dominios, servicios y suscripciones. Los vencimientos aparecen como resumen de Inicio.
3. Aprobar un único selector ARS/USD que controla indicadores monetarios y gráfico, conservando cada vencimiento en su moneda de origen.
4. Aprobar la densidad predeterminada, el tamaño tipográfico y el orden móvil: pendientes, evolución, solicitudes, vencimientos y proyectos.
5. Aprobar accesos rápidos concentrados y pantallas pendientes explícitas. El formato de PDF y las reglas comerciales siguen abiertos.
6. Aprobar preferencias y lectura de notificaciones almacenadas solo en el dispositivo durante esta etapa.

La implementación queda detenida en Grupo A, lista para tu revisión. No se inició Grupo B ni se integró automáticamente ninguna rama.

## Documentación complementaria

- [Arquitectura, archivos y procedimiento de integración](ARQUITECTURA.md)
- [Validación, resultados y límites](VALIDACION.md)
- [Revisión visual, datos extremos y skills](REVISION-UI.md)

- [Lista exacta de archivos creados](ARCHIVOS.md)
