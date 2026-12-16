# Revisión visual — segunda revisión

Se inspeccionó el catálogo de skills y se aplicaron las instaladas pertinentes, sin agregar paquetes ni servicios pagos. Impeccable, Frontend Design, UI/UX Pro Max, UI Styling, Brand y Canvas Design no estaban disponibles en esta sesión.

| Skill | Aplicación concreta en esta revisión |
| --- | --- |
| Emil Design Engineering (`C:/Users/caste/.agents/skills/emil-design-eng/SKILL.md`) | Operaciones frecuentes inmediatas, cuatro métricas alineadas, tablas compactas, jerarquía tipográfica, formularios por grupos y contexto conservado al abrir fichas |
| Review Animations (`C:/Users/caste/.agents/skills/review-animations/SKILL.md`) | Hover con transformación de 2 px y profundidad suave, entrada modal breve, presión en botones; sin animaciones continuas ni franjas/neón; reducción de movimiento elimina transiciones y desplazamientos |
| Break UI (`C:/Users/caste/.agents/skills/break-ui/SKILL.md`) | Nombres largos/Unicode, importes extremos, vacío, 1.000 solicitudes, búsqueda sin resultados, datos locales incompletos, pagos parciales/anulados, fechas límite, cuotas y estados de conversión |
| Mobile Native (`C:/Users/caste/.agents/skills/mobile-native/SKILL.md`) | Pantalla completa en modales móviles, `dvh`, scroll interno natural, footer disponible, inputs de 16 px, adaptación de tablas a registros apilados, navegación móvil y preferencias de movimiento |

Se reutilizaron Logo, Button, campos, iconos de línea, glifo oficial de WhatsApp, temas, tokens y privacidad de importes existentes. El engranaje y el icono de edición son SVG locales del administrador; ningún componente público se modificó.

## Cambios visibles

| Antes | Ahora | Propósito |
| --- | --- | --- |
| ARS/USD filtraba registros | Convierte visualmente los mismos importes y conserva originales | Comparación económica sin perder clientes o cobros |
| Inicio con gráfico y actividad | Resumen mensual compacto con registro de pagos y recordatorios | Acceso a tareas diarias |
| Proyectos e Infraestructura en menú | Servicios dentro de Clientes y costos solo para análisis | Organización solicitada sin inventar otra gestión de gastos |
| Detalles como páginas separadas | Fichas modales compartidas con pestañas y pie de acciones | Conservar búsqueda, filtros y posición de la lista |
| Dos acciones de cobros | Un único Registrar pago; abonos generados automáticamente | Evitar duplicados y entradas manuales repetitivas |
| Importes de cobros como un registro único | Obligaciones separadas de recibos y anulaciones auditadas | Representar pagos parciales y correcciones sin borrar historia |
| Barras horizontales de servicios | Donut con total, importes, porcentajes, leyenda y foco | Mostrar distribución sin duplicar ingresos |
| Superficies y controles dispares | Borde, vidrio discreto, radios y alturas compartidos | Consistencia en ambos temas |

## Verificación real

Se recorrieron las siete vistas actuales en 1920×1080, 1440×900, 1366×768, 768×1024, 390×844 y 360×800, en ambos temas. Las fichas/formularios se revisaron adicionalmente en 1440/390/360 px. Las cuatro métricas permanecen en una fila en escritorio. No se detectaron desbordamientos de página ni botones/indicadores recortados en la matriz final.

Se revisaron capturas reales de Inicio, Cobros, Estadísticas, formularios, fichas y móvil. Se ajustaron ancho y gutter de los modales móviles, la distribución del donut y la densidad de filas después de esa inspección. Las capturas finales están en [revision-2/CAPTURAS.md](revision-2/CAPTURAS.md).

Se probaron foco contenido y restaurado, Escape, descarte de formularios, pestañas con teclado, nombres accesibles, bloqueo del scroll, textos ocultos en tooltips/gráficos, menú móvil y comportamiento con movimiento reducido. Los tres tonos de texto base superan 4,5:1 sobre fondo y superficie elevados en ambos temas, comprobados con los valores del navegador.

Alcance: Chrome instalado y tamaños emulados. No se afirma prueba en teléfono físico, Safari/Firefox, teclado del sistema, lector de pantalla ni auditoría completa con axe. Esos controles requieren dispositivos/herramientas adicionales y no se sustituyen por capturas.

El material visual anterior permanece en `revision-integral/` como histórico. La versión actual y sus decisiones corresponden a `revision-2/`.
