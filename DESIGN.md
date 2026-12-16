# DESIGN.md · Identidad visual MC.

Identidad aprobada en el Bloque 2: **titanio esmerilado + Sora** (antes «variante B»). Este documento es la referencia para todos los bloques siguientes. Describe lo que está implementado en `src/lab/` y cómo extenderlo sin romperlo.

Código fuente de la verdad:
- Tokens y materiales: `src/lab/lab.css`.
- Movimiento: `src/lab/motion.ts` y `src/lab/public/ambient.ts`.
- Componentes: `src/lab/ui/`.
- Galería viva de componentes: `#/lab/sistema`.

---

## 1. Principios

1. **Sobria, precisa y con profundidad.** Es minimalismo tecnológico con materiales (titanio, grafito, cristal esmerilado) y luz, no una interfaz plana.
2. **Violeta solo como acento.** Se usa en:
   - El punto del logo.
   - La acción principal.
   - El indicador de sección activa.
   - El foco.
   - Detalles de estado.

   Nunca como fondo de grandes superficies ni en degradés decorativos.
3. **Luminosidad equilibrada.** El tema claro es titanio (`#e4e6eb`), no blanco. El oscuro es grafito (`#1d2028`), no negro.
4. **Arte + ingeniería.** Es el rasgo personal. Vive solo en el portafolio público, en la sección «Sobre mí». La administración no lo usa.
5. **Cada elemento tiene una intención:** estética, funcional o comercial. Si no la tiene, se saca.

## 2. Logo

- Se escribe «MC» en Sora 700 con tracking −0.025em. El punto va en `#7C3AED`, y es cuadrado por diseño de Sora.
- Es texto vivo (`ui/Logo.tsx`), no un SVG redibujado. No se modifica, no se deforma y no se le agregan efectos.
- En la landing aparece una sola vez, en el header. En documentos (PDF) va en el encabezado.

## 3. Color

Los tokens son semánticos. Nunca se usan valores sueltos en componentes.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--mc-canvas` | `#e4e6eb` | `#1d2028` | Fondo de página |
| `--mc-surface` | `#f2f3f6` | `#262a33` | Superficies |
| `--mc-raised` | `#fafbfc` | `#2e323d` | Tarjetas elevadas, campos |
| `--mc-fg` | `#1b1d25` | `#f2f3f7` | Texto principal (AA, 13,5 / 14,7) |
| `--mc-fg-2` | `#444855` | `#bfc3cf` | Texto secundario |
| `--mc-fg-3` | `#5b6070` | `#9398a7` | Texto terciario (mínimo AA 4,5) |
| `--mc-brand` | `#7c3aed` | `#7c3aed` | Acción principal, punto del logo |
| `--mc-brand-ink` | `#5b21b6` | `#c4b5fd` | Texto violeta sobre fondo |
| `ok / warn / danger / info` | tonos profundos | tonos pastel | Estados, siempre con su `-soft` |

- Las sombras se tiñen con el fondo (`--shadow-hue`) y nunca son negras puras. Hay cuatro niveles: `--elev-1` a `--elev-4`.
- La lámina de arte usa un papel fijo `#eef0f3` en ambos temas, porque es un objeto físico. En oscuro baja levemente el brillo.

## 4. Tipografía

Las tres familias son locales, están en `/public/fonts` y tienen licencia SIL OFL 1.1. Las licencias están junto a los archivos. No dependen de Google Fonts.

| Rol | Familia | Notas |
|---|---|---|
| Titulares (`.t-display`, `.t-h1`–`.t-h3`) | **Sora** 600 | Tracking −0.04em. Mismo ADN geométrico que el logo. |
| Interfaz y lectura | **Geist** | Cifras tabulares en importes (`.t-amount`, `.tnum`). |
| Código y datos técnicos | **Geist Mono** | Solo código, cotas y referencias técnicas. |

- **Escala:**
  - Display: `clamp(2.375rem, 1.5rem + 3.4vw, 4.5rem)`.
  - h1, h2 y h3 descienden de forma proporcional.
  - Lead: 18–20 px.
  - Cuerpo: 16 px.
  - Caption: 13 px.
- **Medida:** de 40 a 60 caracteres para el texto corrido.
- **Espacios de no separación** en titulares para no dejar preposiciones sueltas («a medida», «a producción»).

## 5. Forma

- Hay una sola escala de radios, con esquinas contenidas:
  - `--r-xs` 6
  - `--r-sm` 8 (controles)
  - `--r-md` 10
  - `--r-lg` 14 (tarjetas)
  - `--r-xl` 18 (paneles grandes)
- Los botones son cápsula (pill).
- Los radios anidados son concéntricos: el radio interior es el exterior menos el padding. Ejemplo: el selector de tema tiene 11 px afuera y 7 px en el indicador.

## 6. Liquid Glass (esmerilado)

| Clase | Uso |
|---|---|
| `.glass` | Header, cápsulas, paneles flotantes |
| `.glass--strong` | Menús, leyendas, contenido legible sobre fondo |
| `.glass--quiet` | Controles secundarios (botón cristal, selector de tema) |
| `.glass--float` | Elementos con elevación máxima (cierre de contacto, menú móvil) |

- **Receta:**
  - Tinte opaco (0,66–0,92).
  - `blur(10px) saturate(1.1–1.15)`.
  - Borde de luz de 1 px (`::before` enmascarado).
  - Reflejo especular (`::after`, sigue al puntero en el header o a la inclinación en la escena).
- **Respaldos:**
  - Sin `backdrop-filter`.
  - `prefers-reduced-transparency`.
  - `prefers-contrast: more`.

  En los tres casos se pasa a una superficie opaca.
- **Dónde no se usa:** el `backdrop-blur` va solo en elementos fijos o superpuestos, nunca en contenido que scrollea en masa. Las barras del cotizador usan un fondo de canvas al 86 % con desenfoque de 12 px.
- Todo hijo de contenido de un `.glass` lleva `relative z-[2]`.

## 7. Profundidad y escenas 3D

- **Escenas:** son CSS 3D puro (`preserve-3d`), sin WebGL. Las medidas van en unidades de contenedor (`cqi`) para que escalen igual en todos los anchos.
- **Escena de portada** (`public/HeroScene.tsx`):
  - Planos «Diseño», «Código» e «Interfaz», más el punto de MC extruido como cubo de cristal.
  - No muestra clientes.
- **Movimiento ambiental** (`public/ambient.ts`):
  - Cada eje suma dos senos de períodos que no son múltiplos entre sí. El movimiento es continuo, sin saltos, y no se repite de forma perceptible.
  - Inclinación máxima: ±10,4° en Y y ±5,3° en X.
  - **No responde al cursor.**
  - **Continuo y sin control de pausa** (pedido explícito): arranca desde la pose de reposo con una rampa de 4 s y después no se detiene. `SPEED` 0,7; menos de 3,5 °/s. Se pausa sin que se note fuera de pantalla (IntersectionObserver, umbral 0) o con la pestaña oculta, y retoma desde la misma pose. `data-running` indica el estado.
  - **WCAG 2.2.2:** un movimiento continuo sin control no cumple el criterio. Alternativas y recomendación en [docs/rediseno/animacion-portada.md](docs/rediseno/animacion-portada.md); pendiente de decisión.
  - Con movimiento reducido queda quieta desde el inicio.
- **Dispositivos de proyectos:**
  - Computadora al 77 % del ancho y celular al 19 %, a la derecha y alineado a la base. El celular nunca tapa la pantalla.
  - Galería inclinada (−22°, 11°). En el detalle giran a la vista frontal con `layoutId` y un spring.
  - Las capturas llenan la pantalla del dispositivo ancladas arriba a la izquierda; la imagen completa se ve en la ampliación.

## 8. Movimiento

| Token | Valor | Uso |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.23,1,0.32,1)` | Entradas, respuestas de UI |
| `--ease-in-out` | `cubic-bezier(0.77,0,0.175,1)` | Movimiento en pantalla, trazos |
| `--ease-drawer` | `cubic-bezier(0.32,0.72,0,1)` | Cajones y hojas |
| Duraciones | 140 / 180 / 240 / 420 / 720 ms | Presionar / rápido / base / lento / escena |
| `spring.stage` | `duration 0.8, bounce 0.12` | Escenas y proyectos |
| `spring.snap` | `duration 0.38, bounce 0.18` | Indicadores (tema, sección activa) |

**Reglas:**
- La UI anima en menos de 300 ms. Solo se animan `transform` y `opacity`.
- `:active` aplica `scale(0.97)`.
- El hover va solo dentro de `(hover: hover) and (pointer: fine)`.
- Nada aparece desde `scale(0)`.
- Las acciones de teclado no se animan.

**Microinteracciones (Bloque 4):**
- Botón principal: sube 1 px y gana sombra violeta al hover; la flecha final avanza 2 px. Presionar siempre gana al hover (`scale(0.97)`).
- Tarjetas seleccionables: suben 1 px al hover, `scale(0.985)` al presionar y un pulso breve (260 ms) al quedar elegidas.
- Apariciones al hacer scroll: listas de «Sobre mí» y pasos de contacto con `revealItem(i)` (fundido + 8 px, una sola vez, escalonado de 50 ms hasta 6 ítems). Sin escuchar el scroll de la ventana.
- **Indicador de carga `mc-loader`:** tres cuadrados que repiten el punto de «MC.», con una onda de 960 ms. Dentro de un botón hereda el color del texto; fuera, violeta. `DotLoader` lo combina con un texto («Verificando la sesión…»). Nunca bloquea la pantalla entera.
- Sin cursores personalizados ni secuestro del scroll.

**Movimiento reducido:**
- Se quitan los desplazamientos y quedan fundidos breves. El indicador de carga solo cambia de opacidad.
- El cambio de tema es instantáneo.
- El scroll interno es inmediato.

**Cambio de tema:**
- Desde el selector: círculo que se expande desde el botón (View Transitions).
- Si lo cambia el sistema operativo: fundido.

## 9. Componentes

Todos los componentes están en `src/lab/ui/` y se pueden ver con todos sus estados en `#/lab/sistema`.

- **Botones** (`Button`, `ButtonLink`):
  - Variantes: primary, secondary, ghost, quiet, danger y glass.
  - Tamaños: sm, md y lg.
  - El texto puede bajar de línea; nunca se corta ni desborda.
- **Selector de tema** (`ThemeToggle`):
  - Interruptor de 68 × 36 px con celdas de 28 px y el indicador cuadrado violeta.
  - La preferencia se guarda en `mc-theme`. El tema se fija antes de pintar, sin parpadeo.
- **Formularios:**
  - La etiqueta va arriba, la ayuda o el error abajo, con `aria-describedby`.
  - El error se anuncia y lleva el foco al campo.
- **Tarjetas seleccionables** (`ChoiceCard`): usan inputs nativos (checkbox o radio) con piel MC.
- **Indicador de pasos** (`Stepper`):
  - El paso actual es el cuadrado violeta.
  - Los pasos recorridos se muestran completos (prop `reached`).
- **Superposiciones:** `Menu` (flechas, Home/End, Escape), `Tooltip` (450 ms, instantáneo si otro acaba de cerrarse), `Dialog` nativo y toasts.
- **Datos:** `Amount` y `AmountToggle` para ocultar importes; `Metric`.
- **Íconos** (`ui/Icon.tsx`):
  - Set propio con grilla de 24 y trazo de 1,6.
  - Los glifos de marca van rellenos y fieles al original. WhatsApp usa el trazado oficial (Simple Icons, CC0).

## 10. Landing pública (una sola página)

**Orden de las secciones** (`views/Landing.tsx`):
1. Hero.
2. Servicios.
3. Proyectos.
4. Sobre mí: ingeniería y creatividad, formación, tecnologías e idiomas.
5. Contacto.
6. Footer.

**Navegación:**
- Los links del header hacen scroll interno (`goToSection`) y actualizan la dirección con `replaceState`.
- La sección activa se detecta con IntersectionObserver.
- `scroll-padding-top` es de 6rem.
- El foco pasa a la sección.

**Acciones:**
- La principal es «Pedir presupuesto», y aparece en dos lugares: el hero y el cierre.
- El botón del header se muestra solo cuando ninguno de esos dos está a la vista. Nunca hay dos botones iguales en pantalla.
- Las acciones contextuales tienen un texto propio: «Ver proyectos», «Quiero una página / un sistema / una plataforma similar» (según el tipo del proyecto) y «Escribime por WhatsApp».
- Cada acción tiene un destino fijo: «Pedir presupuesto» → cotizador (con `?ref` desde un proyecto); «Quiero … similar» y «Escribime por WhatsApp» → `wa.me` con el mensaje prellenado y codificado, en una pestaña nueva, sin envío automático; «Visitar sitio web» → pestaña nueva, solo si hay enlace público confirmado.

**Contacto:**
- Los dos botones tienen el mismo ancho, alto y radio: en fila desde 640 px, apilados debajo.
- «Pedir presupuesto» es el principal en violeta; WhatsApp va en cristal con el glifo oficial en su verde (#15803d en claro, #25d366 en oscuro).
- A la derecha, qué pasa después en tres pasos, con lo que ya promete el sitio (respuesta en menos de 24 horas y propuesta a medida).

**Firma:**
- Es «Diseño & desarrollo por MC», la misma que en los sitios de clientes.
- Enlaza a `https://portafolio-mc.vercel.app/`. Dentro del propio sitio vuelve al inicio sin recargar.

**Sobre mí:**
- Idea: la ingeniería y la creatividad se complementan. Se dice una vez y se muestra en el diseño, no con una ilustración.
- Sin figuras: la curva Bézier se quitó. Apertura en dos columnas (título a la izquierda, texto a la derecha); en celular, una.
- Bloque «Formación» en dos columnas (5:7): a la izquierda formación, idiomas y los enlaces a CV y LinkedIn; a la derecha «Áreas de conocimiento», 5 áreas con ícono propio en una grilla de 2 columnas. En celular se apila.
- «Tecnologías y herramientas» a todo el ancho, en un desplegable cerrado por defecto («Conocé mi perfil técnico en detalle»): botón con `aria-expanded` y `aria-controls`, operable con teclado, panel que anima `grid-template-rows` y queda instantáneo con movimiento reducido. 9 categorías con etiquetas compactas, en 3/2/1 columnas.
- Formación, siempre en este orden: Ingeniería en Sistemas de Información (estudiante avanzada, UTN FRLP) y Técnica en Programación.
- Tecnologías por categoría, en texto, sin barras, porcentajes ni niveles. Solo lo verificado en repositorios reales (`lab/data/about.ts`).
- Idiomas, debajo de formación, con el nivel en la línea de abajo: Español · Nativo, Inglés · Intermedio, Italiano · Básico. Sin banderas, barras ni niveles del marco europeo.
- Frases descartadas que no vuelven: «Me apasiona resolver problemas complejos», «La ingeniería me enseñó a entender cómo funcionan las cosas», «Pintar con acuarelas me enseñó…».

**Contenido:**
- No se inventan estadísticas, testimonios, resultados ni interfaces de clientes.
- Las capturas y los enlaces de proyectos quedan reservados hasta que se aprueben.

**Proyectos** (`lab/data/portfolio.ts`, `public/ProjectsSection.tsx`):
- Modelo tipado y centralizado, listo para cargarse desde una administración futura. Lo no verificado queda vacío.
- Solo se muestran los proyectos con `visibility: "publico"`; los borradores necesitan autorización.
- Cada captura declara su revisión: `aprobada` (se ve), `revision` (solo con `#/lab?capturas=revision`) o `excluida` (nunca: importes, nombres o pantallas administrativas sensibles).
- Galería: carrusel horizontal a sangre, alineado al margen del contenido (`container-type: inline-size`, `--pad`). Se ven unos 3 proyectos en escritorio, 2 en tablet y 1 en celular, con el siguiente asomando. Flechas «Proyectos anteriores» / «Más proyectos» que avanzan de a una página visible, contador «1–3 de N», deslizamiento táctil con `scroll-snap`, y en teclado flechas, Inicio y Fin mueven el foco entre tarjetas. Sin reproducción automática ni scroll horizontal de la página; los controles se ocultan si todo entra. Al cerrar el detalle se restauran la posición del carrusel, el scroll de la página y el foco. Los filtros por tipo aparecen desde 4 proyectos de al menos 2 tipos.
- Laboratorio: `#/lab?muestra=carrusel` agrega 8 proyectos de prueba (`lab/data/fixtures.ts`) para probar el carrusel; nunca forman parte de los datos públicos.
- Detalle a pantalla completa desde 1024 × 576: sin scroll, los dispositivos se escalan con el alto libre (`container-type: size`) y nunca se recortan. Columnas 2:3 hasta 1279 px y 7:5 desde 1280. Si un texto largo no entra, solo la columna de información se desplaza. En celular y pantallas bajas, una columna con scroll: dispositivos, información y capturas.
- Contenido comercial: necesidad, solución, qué permite, mi participación y tecnologías. Sin métricas ni testimonios.
- Sin enlace público no hay botón deshabilitado: una nota explica por qué (sistema privado, prototipo o enlace por confirmar).
- Ampliación de capturas: diálogo con imagen entera (`object-fit: contain`), texto alternativo como pie, flechas, Escape (solo cierra la ampliación) y foco devuelto a la miniatura. Miniaturas con `loading="lazy"`.



## 11. Cotizador

**Distribución en tres zonas** (`views/Cotizador.tsx`):
- Encabezado a todo el ancho: logo de 22 px (antes 19) a 32 px del borde en escritorio, 24 en tablet y 16 en celular; pasos centrados respecto de la pantalla (`grid minmax(0,1fr) · 34rem · minmax(0,1fr)`, columnas laterales iguales); tema y «Salir» juntos (12 px) cerca del borde derecho. En celular y tablet, los pasos pasan a una segunda fila.
- Centro: el único scroll de la vista. Ocupa exactamente el espacio entre las barras, así que ninguna barra tapa contenido y no hay doble scroll.
- Barra de acciones: «Atrás» y «Continuar» / «Enviar solicitud», siempre a la vista, con área segura.
- Por debajo de 34rem de alto (teclado en horizontal, zoom alto) vuelve al scroll de la página, con la barra de acciones fija al final del flujo.
- Salir con respuestas cargadas pide confirmación («Seguir completando» / «Salir sin guardar»); cerrar la pestaña muestra el aviso del navegador.

**Lógica** (`cotizador/logic.ts`, probada con `npm test`):
- Soluciones y rubros admiten selección múltiple. «Todavía no sé» es excluyente y cada cambio se anuncia.
- Catálogo único con título en lenguaje simple y aclaración opcional: 13 funciones de página web, 17 de gestión, 10 de tienda, 13 de portal, 11 de automatización y 8 necesidades para quien todavía no sabe.
- Agrupado por solución elegida; una función compartida aparece solo en el primer grupo que le corresponde.
- Dentro de cada grupo, primero las 6 más útiles para los rubros elegidos; el resto, detrás de «Ver N opciones más». Lo ya marcado nunca queda escondido.
- Las integraciones reguladas o complejas no se prometen: WhatsApp automático aclara que requiere la vía oficial y la verificación de la cuenta; las integraciones «se evalúan».
- «Quiero que me asesores» se combina con funciones marcadas (quedan como punto de partida). Campo libre para necesidades que no están en la lista.

**Paso de contacto:**
- Entra completo sin scroll en notebooks y escritorio (verificado de 1024 × 640 a 1920 × 1080, y hasta 1280 × 600). Desde 768 px: nombre y negocio arriba; medio de contacto y dato a la izquierda; comentarios a la derecha ocupando las dos filas. En alturas bajas se compactan márgenes y el alto mínimo del área de comentarios. En celular y pantallas muy bajas se permite el scroll del centro. Nunca `overflow: hidden`.

**Envío y confirmación** (detalle técnico en [docs/arquitectura/cotizador.md](docs/arquitectura/cotizador.md)):
- «Enviar solicitud» revalida todo; si algo falla en un paso anterior, lleva a ese paso en modo edición.
- Mientras envía: «Enviando…» con `mc-loader`, `aria-busy`, sin otro clic posible y sin cambiar el tamaño del botón.
- Error: mensaje claro en el resumen (`role="alert"`), respuestas intactas y reintento con la misma clave. En límite, servidor caído o sin conexión, ofrece WhatsApp.
- Éxito, solo tras la respuesta del servidor: «¡Recibí tu solicitud!», la promesa de contacto en 24 horas, marca de éxito animada, «Volver al inicio» y WhatsApp como opción secundaria. Sin datos personales ni precios; el foco va al título.
- La insignia «Demostración» y la vista previa de la confirmación solo aparecen donde el envío no está conectado (`VITE_INTAKE_ENABLED`).

**Edición desde el resumen:**
- «Continuar» vuelve directo al resumen.
- Si un cambio de soluciones invalida funciones elegidas, se quitan, se avisa cuáles fueron y se lleva solo al paso de funciones.
- «Cancelar cambios» restaura todo como estaba.

## 12. Portafolio público y administración

| | Público | Administración |
|---|---|---|
| Expresión | Escena 3D, curva de movimiento, cristal flotante | Cristal mínimo, sin escenas |
| Densidad | Aire generoso (`py-24`–`py-32`) | Compacta, tablas y paneles |
| Movimiento | Entradas editoriales, ambiente continuo | Solo retroalimentación de UI |
| Violeta | Acción principal, detalles | Acción principal, foco, estado activo |

**Acceso** (`#/lab/acceso`, `views/Acceso.tsx`):
- Pantalla centrada y sobria, con una tarjeta de cristal. Encabezado equivalente al del cotizador, sin pasos: logo y tema cerca de los bordes (32/24/16 px). Sin enlace de registro.
- Modos: ingreso, recuperar contraseña, correo enviado, nueva contraseña y contraseña actualizada. Mensajes genéricos que no revelan si un correo existe; espera progresiva tras 3 intentos fallidos con cuenta regresiva visible.
- Avisos de sesión vencida y de sesión cerrada.
- Sin variables de Supabase muestra «Acceso no configurado».

**Ruta privada** (`#/lab/privado`, `views/Privado.tsx`): sin sesión redirige al acceso (también si se vuelve durante la transición entre vistas); una cuenta sin permiso no pasa del formulario. Con permiso muestra la estructura de administración existente con la cuenta y «Cerrar sesión» en el encabezado (solo ícono en celular), y un panel con las últimas solicitudes reales del cotizador (nombre, negocio, soluciones, rubros, canal, fecha y estado; sin el dato de contacto). La bandeja completa es del Bloque 7; los módulos, del Bloque 6.

## 13. Responsive y accesibilidad

**Anchos verificados:** 320, 360, 375, 390, 430, 480, 600, 768, 900, 1024, 1180, 1280, 1366, 1440, 1600 y 1920 px, en ambos temas. Alturas de 390 a 1080 px, y el zoom de 125, 150 y 200 % emulado con el viewport equivalente.

**Reglas de responsive:**
- No se usa `overflow-x: hidden` como parche.
- Las acciones pasan a columna cuando no entran en una fila.
- Las áreas táctiles miden 44 px o más.

**Accesibilidad:**
- Contraste AA en todo el texto, medido por prueba. En esta ronda se aclaró `--mc-fg-3` oscuro (#9398a7 → #9a9fae): sobre tarjetas elevadas daba 4,45:1.
- Foco visible: violeta de 2 px con 3 px de separación.
- Enlace para saltar al contenido.
- `aria-current` en la sección activa.
- Diálogos con foco contenido, Escape para cerrar y el foco devuelto al elemento que los abrió.

**Pruebas:**
- `npm test`: lógica del cotizador, proyectos, WhatsApp, router y escena (`node --test`).
- `npm run test:e2e`: Playwright Test con el Chrome instalado (no descarga navegadores). Landing, proyectos, cotizador, auditoría responsive y contraste.
- `npm run test:e2e:responsive`: solo la auditoría responsive.
- E2E de esta ronda: escena sin control de pausa que se detiene y se repite, Sobre mí sin figura, formación y desplegable de tecnologías en 1440/820/390, carrusel (`carrusel.spec.ts`), paso de contacto sin scroll en 8 tamaños de notebook y acceso (`acceso.spec.ts`).
- `npm run test:security`: build, escaneo de secretos (bundle e historial de la rama) y encabezados/CSP en Chrome.
- `npm run db:test` y `npm run db:test:auth`: base, políticas y Auth en local (ver `docs/arquitectura/entorno-local.md`).

## 14. Galería: material público autorizado · 16/12/2026

Graan Studio, ConS Pilates, MUV, Morgana y Bilancio incorporan las fichas y los medios entregados por Duet. Se conserva el diseño del carrusel y los dispositivos, las animaciones, las fichas y el proyecto Veterinaria existente. `gallery-content.ts` guarda la entrega; `approved-gallery.ts` adapta sus datos al modelo original. Los enlaces públicos de los cinco proyectos están confirmados. Morgana y Bilancio incluyen los créditos de Tomás Terruli bajo CAUCE | Soluciones Digitales.

Las nuevas capturas públicas viven en `public/proyectos`; se retiran de `public/projects/muv` las capturas anteriores, incluidas las de paneles privados. No se cambian los permisos de revisión de Veterinaria ni se publican los otros borradores. El visor carga un único recorrido al elegirlo y conserva WebM con respaldo MP4; no se precargan los videos de la galería.

La revisión, las decisiones de medios y privacidad, las capturas y los comandos de verificación se documentan en [la entrega de galería](docs/galeria/2026-12-16/REVISION.md). La preview de esta integración usa el puerto 5210 y las pruebas públicas se ejecutan con `playwright.gallery.config.ts`.
