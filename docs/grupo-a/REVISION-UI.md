# Revisión visual, skills y accesibilidad — prototipo integral

## Skills disponibles y aplicadas

Se inspeccionó el catálogo disponible y se leyeron las skills locales pertinentes. No están disponibles Impeccable, Frontend Design, UI/UX Pro Max, UI Styling, Brand Design ni Canvas Design en el catálogo de esta sesión. No se instalaron herramientas ni dependencias para sustituirlas.

| Skill utilizada | Aplicación concreta |
| --- | --- |
| Emil Design Engineering | Encabezado reducido, jerarquía funcional, reutilización de identidad B, controles frecuentes inmediatos, formularios por grupos y densidad con texto mayor |
| Review Animations | Revisión de curvas, duraciones y frecuencia; paneles con transform/opacity, navegación directa, supresión de movimiento con teclado y `prefers-reduced-motion` |
| Break UI | Escenarios por la misma fábrica de datos: nombres largos y Unicode, importes extremos, vacío, un registro y 1.000 solicitudes paginadas; sin controles flotantes de desarrollo |
| Mobile Native | `dvh`, safe areas y `viewport-fit`, `interactive-widget=resizes-content`, inputs de 16 px, `touch-action: manipulation`, feedback al presionar y color del navegador sincronizado con tema |

Se reutilizan Logo, Icon, Button, campos, selectores, badges, estados, menú y diálogo de `src/lab/ui`; los tokens, fuentes y providers existentes no se modifican. El gráfico y las tablas no requieren una librería adicional.

Los criterios de Mobile Native se comprobaron en código y en Chrome emulado. No se dispone de teléfono físico en esta ejecución: teclado del sistema, áreas seguras reales, tacto, elasticidad de scroll y Safari requieren revisión en hardware. No se afirma una certificación nativa ni una auditoría con lector de pantalla.

## Revisión del cambio visual

| Before | After | Why |
| --- | --- | --- |
| Flecha, breadcrumb, indicador y avatar superior | Tema y notificaciones a la derecha; disparador del menú únicamente en móvil | El contexto está en el título de cada pantalla |
| Texto pequeño y encabezado comercial | «Resumen de actividad», títulos hasta 36 px, cuerpo de 14–15 px y metadatos de 12 px | Facilita el uso cotidiano sin sacrificar legibilidad |
| Menú con Gastos, Portafolio y Mi sitio | Estructura exacta solicitada; engranaje al lado de Cerrar sesión | Elimina módulos que la usuaria decidió retirar |
| Perfil con tres puntos | Avatar circular, nombre y rol, salida y configuración | Respeta el bloque aprobado y evita controles redundantes |
| Pantallas de preparación | Nueve vistas principales y sus fichas/formularios relacionados | Permite recorrer la experiencia completa |
| Acciones con mensajes sin cambiar registros | Estado local compartido, historial y persistencia real en navegador | Hace evaluables los flujos simulados |
| Fixtures separadas por pantalla | Dataset único con IDs y selectores por moneda/período | Mantiene coherencia entre fichas, pagos y métricas |
| Detalles extensos sin estructura | Pestañas para clientes/proyectos y páginas completas para formularios largos | Evita fichas interminables y modales gigantes |
| Prioridad de escritorio copiada al móvil | Seguimientos primero, análisis después, listas apiladas | Hace accesibles las tareas de atención desde el inicio móvil |

## Hallazgos corregidos durante la revisión

| Hallazgo | Evidencia / corrección |
| --- | --- |
| Un diálogo cerrado podía seguir visible durante su transición al abrir otra confirmación | Las confirmaciones y el editor de contacto se montan solo cuando están abiertos; desaparece la superposición al encadenar acciones |
| Dos controles del contacto tenían el mismo nombre «Cerrar» | Se conserva el icono Cerrar y la acción secundaria pasa a Cancelar, junto a Guardar borrador |
| Un borrador de contacto necesitaba un resultado consultable | Se conserva el texto por módulo/registro, se recupera al abrir de nuevo y se agrega historial; no altera estado comercial |
| Los datos iniciales necesitaban cronología compartida | Prueba de fechas entre altas, solicitudes, propuestas, proyectos, hitos y pagos; anualidades y gastos históricos coherentes |
| Guardar datos locales truncados podía dejar estructuras incompletas | Validación de campos, tipos, importes y referencias antes de cargar un snapshot |
| Restablecer los datos debía actualizar también el perfil visible | El borrador del formulario sigue el perfil restaurado del estado; se conservan preferencias y se reinician las lecturas de avisos de práctica |
| Períodos creados manualmente podían quedar fuera del selector fijo | Los selectores de período se derivan de los registros disponibles |

Las primeras ejecuciones también detectaron dos aserciones propias que se ajustaron al DOM correcto: perfil de escritorio frente a la copia del menú móvil cerrado y 992 solicitudes activas dentro del escenario de 1.000 registros totales. No se alteró ninguna prueba de Claude. La última ejecución completa aprueba todos los casos.

## Datos extremos y layout

La variante `?data=worst` usa el mismo límite de datos que el modo normal. Incluye nombre compuesto con diacríticos, japonés/emoji, nombre de proyecto largo y un importe de ARS 987.654.321.098,75. Los números se mantienen completos, las tablas tienen scroll local cuando corresponde y las fichas móviles envuelven los nombres.

`?data=many` tiene 1.000 solicitudes en total, con sus relaciones originales conservadas; 992 están activas. Solo siete filas por página se renderizan en el listado de activas. Vacío, error y carga tienen estados propios.

La matriz prueba 1920×1080, 1440×900, 1366×768, 768×1024, 390×844 y 360×800 en ambos temas. Las fichas y formularios se prueban adicionalmente en 1440, 390 y 360 px en ambos temas. No se detectó scroll horizontal de página, botones o indicadores recortados en esa matriz. El menú de escritorio no necesita scroll vertical en las alturas indicadas.

## Movimiento

| Before | After | Why |
| --- | --- | --- |
| Posible animación de cambios de ancho o sección frecuentes | Cambio inmediato de distribución y navegación | Evita retrasar tareas repetidas y animar layout |
| Controles de selección animados | Radio tabs administrativos sin animación posicional | Flechas de teclado reciben respuesta directa |
| Confirmaciones que persistían al cerrar | Cierre inmediato del componente; entrada del diálogo heredado | La respuesta a una confirmación no deja capas superpuestas |
| Movimiento sin distinción de medio de entrada | Media query de reducción de movimiento y supresión al usar teclado | Mantiene orientación sin imponer desplazamientos |

Veredicto del movimiento agregado: **Approve**. Se preservan curvas y tiempos breves existentes para paneles y pulsaciones; no se agregan animaciones decorativas continuas, `transition: all`, `scale(0)` o animaciones de ancho. El color y hover de componentes heredados mantienen su implementación; no se modificó el sistema público de movimiento.

## Alcance de accesibilidad

Verificados: roles, nombres de controles, foco visible, salto al contenido, navegación por pestañas con flechas, foco contenido/restaurado en panel móvil, estado de lectura, mensajes y movimiento reducido. Contraste AA comprobado para los tres tonos principales de texto sobre superficie y fondo en ambos temas. Gráficos cuentan con tabla de datos enfocada y los importes ocultos tienen nombres accesibles.

No se instalaron axe ni navegadores adicionales; no se afirma cobertura de todos los lectores de pantalla, Safari/Firefox o hardware físico. Las capturas se generan con movimiento reducido para reproducibilidad y las interacciones también se prueban en el modo habitual.
