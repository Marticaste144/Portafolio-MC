# Revisión visual y de interacción

## Skills disponibles y utilizadas

Se inspeccionó el catálogo de skills provisto por el entorno y se enumeraron los archivos locales de skills de usuario. No se encontraron Impeccable, Frontend Design ni UI/UX Pro Max en el catálogo disponible. No se instalaron herramientas para sustituirlas ni se usaron servicios pagos.

| Skill aplicada | Aporte concreto |
| --- | --- |
| `emil-design-eng` | Jerarquía operativa, reaprovechamiento de identidad B, acciones frecuentes inmediatas, feedback de pulsación, popovers coherentes y superficies menos decorativas que la landing |
| `break-ui` + correcciones autorizadas por el pedido | Fixture extrema por la misma interfaz que Demo, selector DEV persistente en URL, pruebas con nombres largos, caracteres no latinos, importes del rango admitido por el esquema, cero/un registro y 1.000 filas |
| `review-animations` | Revisión de duración, propiedades animadas, frecuencia, foco, movimiento reducido y teclado; transiciones de panel de 220 ms, mensajes de 180 ms y pulsación de 140 ms |

Archivos leídos: `C:\Users\caste\.agents\skills\emil-design-eng\SKILL.md`, `break-ui\SKILL.md`, `break-ui\CATALOG.md`, `review-animations\SKILL.md` y `review-animations\STANDARDS.md`.

Las demás skills del catálogo se revisaron por pertinencia: `imagegen`, `openai-docs`, `skill-creator`, `skill-installer`, `find-skills`, `mobile-native`; las de Google Drive/Docs/Sheets/Slides/comentarios; Pages y comentarios/organización/schedules; Sites y Remix; plugin-management; video-understanding; visualize; y Work Pets. No se aplicaron porque esta tarea es implementación web local sin generación de imágenes, integración con OpenAI, instalación de skills, app nativa, documentos remotos, publicación, video o mascotas. La visualización económica se implementó directamente en el proyecto, sin una herramienta adicional. Se aplicaron criterios de accesibilidad, responsive y rendimiento con las herramientas ya presentes.

## Sistema visual

Se inspeccionaron `DESIGN.md`, `src/lab/lab.css`, el logo original y los componentes de interfaz existentes. Se mantienen Sora para titulares/logo, Geist para interfaz, violeta MC, Titanio/Grafito y Liquid Glass contenido en la navegación. Las tablas y formularios usan superficies de lectura, sin perspectiva ni movimiento ornamental.

El resumen monetario distingue cobrado de pendiente y comparte un selector ARS/USD. Los costos y el resultado se ubican debajo del gráfico para no crear dos tarjetas adicionales. Los proyectos usan estados y próximas tareas, sin porcentajes. Se omite un buscador global ficticio y un feed de actividad repetitivo.

En móvil, los pendientes se muestran primero, las tablas se convierten en registros apilados y el menú usa un panel modal. En altura baja de notebook, el menú reduce espacios y conserva scroll propio cuando hace falta. El contenido principal mantiene scroll vertical natural.

## Superficie de datos — Break UI

Los límites del esquema se consultaron en lectura; no hubo modificaciones de migraciones ni tablas. Son referencia de pruebas, no nuevos contratos de validación.

| Valores renderizados | Fuente tipada | Límite/estado | Casos preparados |
| --- | --- | --- | --- |
| Negocio, rubro, solución y estado de solicitud | `RequestItem` / `demo.ts` | Presentación con cadenas; `business_name` real admite hasta 160 caracteres y `rubro_other` 120. Catálogos reales deberán mapearse. | Cooperativa con nombre compuesto, Jo, japonés/emoji, solución larga, tres estados |
| Fechas de solicitudes, propuestas, avisos y vencimientos | Campos ISO del adaptador | Formato ISO local; no valores de reloj o zona horaria implícitos | Fechas de corte, futuras y vencidas; formato UTC de calendario |
| Cliente, nombre, estado y próxima tarea de proyecto | `Project` | Cadenas sin máximo en interfaz; `next` opcional | Nombre largo y próxima tarea ausente, sin línea vacía artificial |
| Título/detalle/categoría de vencimiento | `Deadline` | Cadenas sin máximo en interfaz; categoría enumerada | Dominio largo, abono vencido y tres tipos de renovación |
| Valores cobrados, pendientes, egresos y resultado | Movimientos/cuentas tipadas | Monedas enumeradas; importes reales de referencia `numeric(14,2)` | ARS 987.654.321.098,75, decimales, cero, USD, ocultamiento |
| Valores y ejes del gráfico | `chartSeries` | Seis meses derivados de fecha de corte | Mes con cero ingresos, escala extrema, tabla alternativa y privacidad |
| Clientes, solicitudes, pendientes y no leídas | Resumen y colecciones | Números sin máximo en interfaz | 0, 1, 8, 1.284 clientes, 500 solicitudes nuevas de 1.000 registros |
| Cantidad de registros y páginas | `RequestsTable` | Pagina cuatro filas antes de renderizar | 0, 1, 4 y 1.000 registros, búsqueda sin resultados |
| Título, descripción, categoría y fecha de notificación | `Notice` | Cadenas sin máximo en interfaz; destino enumerado | Aviso con negocio largo, seis categorías, leído/no leído, filtro vacío |
| Etiquetas de navegación y módulos | `MODULES` | Catálogo fijo; no proviene de API | Sección activa, tooltips, menú contraído y scroll en altura baja |
| Títulos y descripciones de preparación/acciones | `MODULES`, catálogo de accesos | Texto fijo; no se muestra como funcionalidad disponible | Presupuesto pendiente, cinco accesos, destino conocido |
| Perfil, contacto y mensajes de seguridad | Vista local de referencia | Perfil fijo de presentación; sin datos de cuenta real | Avatar tipográfico sin imagen remota, edición pendiente |
| Valores de campos de biblioteca | Estado local | Nombre 180 y notas 1.000 solo en ejemplo; no contrato comercial | Validación nativa, importe decimal, moneda, fecha y notas opcionales |
| Preferencias | `usePreference` y providers existentes | Valores validados por tipo | Persistencia, ambos temas y almacenamiento tolerante a error |

Los identificadores no se exponen como contenido comercial. Los importes y fechas no se truncan. Los textos de identificación se permiten envolver; los números monetarios se mantienen completos. Los listados no renderizan 1.000 filas simultáneamente. No se usa `dangerouslySetInnerHTML` ni imágenes remotas.

## Hallazgos y correcciones

El pedido autoriza implementar y corregir la interfaz. Se aplicaron las correcciones durante esta ejecución; no se dejó una aprobación intermedia impidiendo completar el Grupo A.

| # | Severidad original | Campo / caso | Qué se observó | Corrección |
| --- | --- | --- | --- | --- |
| 1 | Broken | Menú móvil / ciclo completo de Tab | Chrome nativo podía llevar el foco fuera del contenido al agotar los controles; la prueba falló | Ciclo explícito de Tab/Shift+Tab dentro de `Drawer`, Escape y restauración del disparador. `src/admin/components.tsx` |
| 2 | Broken | ARS extremo con contenido ampliado al 200 % | El mínimo de la grilla y las cifras sin corte producían ancho de página extra | Contenedor de ancho disponible y reflujo de tarjetas/paneles; prueba y captura finales. `src/admin/admin.css` |
| 3 | Ugly | Nombre de solicitud móvil largo | El contenedor del menú contextual recibía el mismo `flex: 1` que el texto y reservaba ancho innecesario | Solo el primer hijo textual crece; el menú conserva su ancho natural. `src/admin/admin.css` |
| 4 | Ugly | Etiqueta «ESCENARIO» de la herramienta de revisión | El shrink-to-fit de una barra centrada partía la etiqueta en móvil | Ancho por contenido, selector compacto y etiqueta sin salto. `src/admin/admin.css` |
| 5 | Fragile | Importe elevado / columna compacta | El CSS inicial permitía cortar la cifra entre dígitos; riesgo inferido del código, sin atribuir una captura inexistente | Código de moneda separable, cifra completa y tarjetas que amplían su espacio. `src/admin/components.tsx`, `src/admin/admin.css` |

| 6 | Broken | Cifras en la tabla de evolución a 320 px | La cifra extrema invadía la columna de gastos, aunque la página no desbordaba | Tabla con ancho mínimo legible y scroll horizontal local, región etiquetada y enfocable; probado en ambos temas. `src/admin/Dashboard.tsx`, `src/admin/admin.css` |

Sostenido en las comprobaciones: nombres con diacríticos y japonés/emoji, dominios largos, próxima tarea ausente, monedas separadas, un único registro con concordancia singular, vacío, error recuperable, carga y 1.000 filas paginadas. Los nombres largos permanecen legibles. El dashboard admite de 320 a 1920 px y altura de notebook de 640 px sin ancho de página adicional en la matriz probada.

El selector está disponible en http://127.0.0.1:5206/admin-preview.html#/inicio?data=worst. Estados: Demo / Extremos / Vacío / Un registro / 1.000 filas / Carga / Error. RTL no es un idioma soportado por este producto y no se afirma cobertura RTL.

## Revisión de movimiento — Emil / Review Animations

| Before | After | Why |
| --- | --- | --- |
| Menú lateral potencialmente animable en ancho | Cambio de distribución inmediato, sin animación de width/margin | Es una acción frecuente; evita recalcular layout durante una transición |
| Tabs monetarios con indicador compartido animado | `AdminSegmented` sin animación de selección | Respuesta inmediata a flechas del teclado y cambios frecuentes |
| Entrada de panel sin distinción de frecuencia | Transform/opacity, 220/180 ms, curva drawer existente | Mantiene orientación espacial en una acción ocasional sin retrasar trabajo |
| Teclado identificado solo al pulsar Tab | Cualquier interacción de teclado activa la supresión de movimiento administrativo | Enter/Escape también requieren respuesta inmediata |
| Mensajes que podrían reiniciar keyframes | Transición CSS con `@starting-style`, origen y desplazamiento breve | Entrada discreta sin animaciones decorativas continuas |
| Preferencias de movimiento no centralizadas | `MotionConfig reducedMotion="user"`, media query local y override de teclado | Preserva la preferencia del sistema y evita movimiento posicional |

Veredicto del código administrativo agregado: **Approve** tras las correcciones. No hay `transition: all`, `scale(0)`, animación de ancho ni `ease-in` de interfaz en los estilos nuevos. Hover de movimiento no se usa; hover de color está limitado a dispositivos con puntero fino. Los providers y componentes heredados conservan su implementación; la selección frecuente usa una variante administrativa inmediata. La revisión no certifica animaciones de la landing, que no se modificaron.

## Límites de la revisión

Se revisó con Chrome real instalado y capturas, no con una maqueta. La cobertura de contraste mide los tokens principales de texto sobre superficie en ambos temas y las pruebas existentes de combinaciones AA. Se verificaron roles, nombres accesibles, foco y teclado. No se instaló axe ni se realizó una auditoría completa con lector de pantalla, Safari o Firefox. Las capturas se generaron con movimiento reducido para reproducibilidad; las transiciones también se ejercitaron en las pruebas de interacción normales.
