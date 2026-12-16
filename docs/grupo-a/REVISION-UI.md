# Revisión visual y skills — tercera revisión

Se revisó el catálogo instalado. Se aplicaron Emil Design Engineering, Review Animations, Break UI y Mobile Native. Impeccable y las otras skills de UI/UX mencionadas no estaban instaladas; no se agregaron herramientas, paquetes ni gastos.

## Diseño y jerarquía

| Before | After | Why |
| --- | --- | --- |
| Moneda, ojo e información separados | Contenedor único y cotización dentro del desplegable | Reduce controles y conserva la referencia económica |
| Métricas planas o con tratamiento dispar | Componente Stat compartido, reflejos, geometría violeta, valores blancos en oscuro | Mantiene identidad y jerarquía consistente |
| Inicio alto y con importes repetidos | Distribución 65/35 y filas compactas, sin resumen duplicado | Prioriza operaciones y permite verlo completo en escritorio |
| Modales que llenaban el alto disponible | Alto intrínseco; 520 px para formularios simples y 870 px para fichas | Elimina espacio vacío y scroll innecesario |
| Ficha con siete solapas | Información/Servicios/Pagos/Presupuestos | Agrupa condiciones, notas y seguimiento sin dispersarlos |
| Datos económicos de costos y resultado en Estadísticas | Ingresos y actividad comercial, con los costos solo internos | Aplica la nueva organización solicitada |
| Historial global mezclado con notificaciones | Solo avisos útiles en dropdown de 410 px | Separa atención y auditoría |

Criterios de Emil aplicados: controles frecuentes inmediatos, densidad de información con tipografía mayor, radios moderados, estados semánticos, edición cerca del dato y conservación del contexto al cerrar una ficha. No se modificó la identidad, las fuentes o los componentes públicos.

## Revisión de movimiento

Referencia local: `C:/Users/caste/.agents/skills/review-animations/STANDARDS.md`.

| Before | After | Why |
| --- | --- | --- |
| Sombra interpolada al hover | Capa con sombra estática y transición de opacidad en `revision3.css:213` | Evita animar box-shadow y mantiene profundidad dinámica |
| Decoración ligada a la superficie completa | Círculos internos con transform y recorte propio en `revision3.css:216` | Conserva los límites de la card y no desplaza el texto |
| Posible aparición desde un origen genérico | Popovers desde la esquina del disparador, escala .98 y curva fuerte | Mantiene continuidad espacial sin salto exagerado |
| Aparición de barras mediante dimensión animada | Alto estático para el valor e interior con scaleY, 250 ms (`revision3.css:173`) | La animación ascendente no interpola layout |
| Foco rectangular alrededor de círculos SVG | Trazo del segmento y foco por teclado (`revision3.css:69`) | Elimina la mancha y conserva una señal accesible |
| Movimiento al abrir con teclado | Apertura inmediata y gráficos sin entrada animada (`revision3.css:199`, `:226`) | No demora interacciones repetidas |
| Posible rotación distinta al reducir movimiento | Orientación fija de −90°, sin escala, en ambos modos (`revision3.css:227`) | Conserva el significado visual del gráfico |

Duraciones de 120–250 ms, curva `cubic-bezier(.23,1,.32,1)`, hover por capacidad de puntero fino y ausencia de animaciones continuas. El movimiento reducido elimina desplazamientos y conserva una atenuación breve cuando sirve para mantener continuidad. Las aperturas por teclado son inmediatas.

**Veredicto: Approve.** No quedan animaciones de layout o sombras en los efectos nuevos; se comprobó el comportamiento normal, teclado y reducción de movimiento. No se afirma una medición de FPS en hardware móvil.

## Break UI

| Campo | Fuente | Límite representado | Tratamiento |
| --- | --- | --- | --- |
| Negocio/contacto | Clientes y solicitudes | Hasta 160/120 caracteres en formularios; textos Unicode en fixtures | Envolver; nunca cortar la identificación en la ficha |
| Importes | Abonos y pagos compartidos | Caso extremo de $987.654.321.098,75 | Formato argentino, números tabulares y envoltura completa |
| Correo/URL | Cliente | Sin límite productivo definido en esta etapa | Corte permitido entre caracteres mediante overflow-wrap |
| Estados | Enumeraciones | Incluye etiquetas comerciales largas | Badge semántico con texto, punto y borde |
| Colección | Fábrica compartida | Vacío, uno y 1.000 solicitudes | Estado vacío, singular y paginación |
| Calendario | DateField | Meses de cinco/seis semanas, móvil 360/390 | Popup sobre el modal, siete columnas y teclado |
| Imagen | Logo local opcional | Hasta 300 KB por formulario | Iniciales como alternativa y recuperación ante error de imagen |

Se usaron `?data=worst`, `empty`, `one` y `many` por la misma frontera de datos. El caso extremo conserva relaciones y no sobrescribe la copia normal. Se detectó y corrigió el recorte del calendario después de comparar capturas reales, además del alto estirado de modales. Las métricas, tablas, filtros, nombres largos y menús permanecieron dentro del ancho en la matriz final.

## Mobile Native

Se conservan `dvh`, área segura, `viewport-fit`, entrada de 16 px, feedback de pulsación, `touch-action: manipulation`, scroll interno y navegación móvil. Los formularios simples tienen altura natural; las fichas completas usan la pantalla disponible. Hover se limita al puntero fino; no se deshabilita el zoom.

Verificado en código y Chrome emulado. Quedan para teléfono físico: teclado del sistema, safe areas reales, tacto, scroll elástico y comportamiento de Safari. No se afirma que la emulación certifique una experiencia nativa.

Capturas finales: [revision-3/CAPTURAS.md](revision-3/CAPTURAS.md). Se revisaron visualmente Inicio, Cobros, fichas, programación de abono, calendarios, notificaciones y gráficos, en ambos temas y móvil.
