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
  - Corre solo en pantalla y con la pestaña visible.
  - Tiene botón «Pausar movimiento», que se recuerda en `mc-ambient-paused`.
  - Con movimiento reducido queda quieta y el botón no aparece.
- **Dispositivos de proyectos:**
  - Computadora al 77 % del ancho y celular al 19 %, a la derecha y alineado a la base. El celular nunca tapa la pantalla.
  - Galería inclinada (−22°, 11°). En el detalle giran a la vista frontal con `layoutId` y un spring.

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

**Movimiento reducido:**
- Se quitan los desplazamientos y quedan fundidos breves.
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
4. Sobre mí: arte e ingeniería, acuarelas reales y formación y herramientas.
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
- Las acciones contextuales tienen un texto propio: «Ver proyectos», «Quiero un sistema similar» y «Escribime por WhatsApp».

**Firma:**
- Es «Diseño & desarrollo por MC», la misma que en los sitios de clientes.
- Enlaza a `https://portafolio-mc.vercel.app/`. Dentro del propio sitio vuelve al inicio sin recargar.

**Arte e ingeniería:**
- Lámina generativa en SVG: cuadrícula, círculos de construcción y cotas que se transforman en aguadas.
- Las aguadas se simulan con turbulencia y desplazamiento, borde de secado, acumulación de pigmento y granulado.
- Lleva una leyenda explícita: no es una obra de Martina.
- Las acuarelas reales van en los espacios «Acuarela 1–3».

**Contenido:**
- No se inventan estadísticas, testimonios, resultados ni interfaces de clientes.
- Las capturas y los enlaces de proyectos quedan reservados hasta que se entreguen.

## 11. Cotizador

**Distribución:**
- Arriba, una barra fija con el logo, el tema y el progreso. En pantallas de menos de 34rem de alto deja de ser fija.
- Abajo, una barra fija con «Atrás» y «Continuar», que respeta el área segura.

**Lógica** (`cotizador/logic.ts`, probada con `npm test`):
- Las soluciones admiten selección múltiple.
- «Todavía no sé» es excluyente y cada cambio se anuncia.
- Las funciones son la unión de las que corresponden a las soluciones elegidas, sin duplicados.

**Edición desde el resumen:**
- «Continuar» vuelve directo al resumen.
- Si un cambio de soluciones invalida funciones elegidas, se quitan, se avisa cuáles fueron y se lleva solo al paso de funciones.
- «Cancelar cambios» restaura todo como estaba.

## 12. Portafolio público y administración

| | Público | Administración |
|---|---|---|
| Expresión | Escena 3D, lámina de arte, cristal flotante | Cristal mínimo, sin escenas ni arte |
| Densidad | Aire generoso (`py-24`–`py-32`) | Compacta, tablas y paneles |
| Movimiento | Entradas editoriales, ambiente continuo | Solo retroalimentación de UI |
| Violeta | Acción principal, detalles | Acción principal, foco, estado activo |

## 13. Responsive y accesibilidad

**Anchos verificados:** 320, 360, 375, 390, 430, 768, 1024, 1280, 1366, 1440 y 1920 px, en ambos temas. También el zoom (125, 150 y 200 %) y la altura baja (360 px).

**Reglas de responsive:**
- No se usa `overflow-x: hidden` como parche.
- Las acciones pasan a columna cuando no entran en una fila.
- Las áreas táctiles miden 44 px o más.

**Accesibilidad:**
- Contraste AA en todo el texto.
- Foco visible: violeta de 2 px con 3 px de separación.
- Enlace para saltar al contenido.
- `aria-current` en la sección activa.
- Diálogos con foco contenido, Escape para cerrar y el foco devuelto al elemento que los abrió.

**Pruebas:**
- `npm test`: lógica.
- `tests/e2e/flows.js` y `tests/e2e/audit-responsive.js`: se corren con Playwright.
