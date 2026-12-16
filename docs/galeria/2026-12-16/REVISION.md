# Integración de la galería MC · 16/12/2026

Se integran Graan Studio, ConS Pilates, MUV, Morgana y Bilancio sobre la galería existente de `rediseno/bloque-1-identidad`. Se conserva Veterinaria, que ya estaba publicada, y los otros proyectos siguen como borradores.

No se importó el diseño de `referencia-visual/index.html`. Se mantienen el carrusel, su perspectiva, la transición compartida de dispositivos, los filtros, los controles, las fichas a pantalla completa, la ampliación de capturas y la identidad MC. Las hojas de estilo y los tokens de movimiento existentes no se modificaron.

## Material y trazabilidad

Origen: carpeta extraída `Downloads/portafolio-mc-galeria/portafolio-mc-galeria`. Se inspeccionaron los 167 archivos, INTEGRACION.md, LEEME.md, enlaces.md, galeria-proyectos.ts, fichas.json, las cinco fichas individuales y la referencia HTML. Las fichas JSON individuales coinciden con el conjunto. `auditoria/inventory.json` registra rutas relativas, tamaños, SHA-256, dimensiones y metadatos de los videos; no incluye datos del entorno ni credenciales.

`gallery-content.ts` conserva los contenidos tipados entregados. `approved-gallery.ts` los adapta al modelo original, con textos alternativos, créditos separados y los IDs anteriores de MUV y Morgana para conservar referencias existentes al cotizador. Las tecnologías y funcionalidades se toman del material preparado por Duet; esta integración no supone una auditoría de los repositorios de los clientes.

Se incorporaron 149 recursos de producción (129 WebP y 20 archivos de video, 18,36 MiB en disco). No se copiaron originales PNG, documentos ni el prototipo de referencia a la carpeta pública. Las versiones alternativas de logo quedan disponibles sin solicitarse desde la galería.

## Medios y privacidad

- Capturas de escritorio: 1440 × 900. Miniaturas: 480 × 300. Se utilizan miniaturas en la tira y `srcset` en los dispositivos para evitar descargar siempre la captura grande.
- Capturas móviles: 390 × 844 y variantes de 457 × 992. Son un incremento moderado de resolución, no imágenes 2×. Se conservan sin ampliaciones artificiales y se declaran mediante descriptores de ancho.
- Se muestra la imagen completa con `object-fit: contain`; la ampliación conserva su proporción. No se alteraron ni regeneraron las capturas originales.
- Recorridos de escritorio: 1280 × 800; móviles: 456 × 988; duración entre 7 y 15 segundos. Son secuencias de capturas, sin pista de audio. Se explicita su naturaleza en el visor.
- VP9/WebM primero y H.264/MP4 de respaldo. El conjunto WebM ocupa 3,00 MiB frente a 10,37 MiB de MP4: aproximadamente 71 % menos. Los MP4 tienen `moov` antes de `mdat` para reproducción progresiva. Se reutiliza la compresión entregada.
- No se monta ningún `<video>` hasta elegir un recorrido. Solo existe un reproductor, con controles nativos, `playsInline`, sin bucle y `preload="none"`. La reproducción comienza como consecuencia del clic; se pausa al ocultar la página o perder visibilidad. Al cerrar se retiran las fuentes y se libera la carga.
- Las capturas y los cuadros muestreados de los diez recorridos se revisaron en las planchas de `auditoria/`. Se muestran sitios públicos, formularios sin credenciales y, en Bilancio, ejemplos comerciales de la landing identificados como ficticios por el material de origen. No se incorporaron paneles privados ni registros de alumnos, pacientes o pagos reales.
- Se conservan fotografías públicas suministradas con el paquete: MUV incluye personas en su hero/galería y Morgana muestra trabajos de cabello de espaldas. No se infieren identidades ni se agregan datos personales a las descripciones.
- Se retiraron las diez capturas anteriores de MUV de `public/projects/muv`, incluidas las de administración. Ocultarlas en el modelo no impedía su acceso por URL directa. La entrega actual utiliza exclusivamente `/proyectos/muv`.
- La galería de la landing anterior reutiliza las seis nuevas capturas públicas de MUV para que no queden referencias a archivos retirados; su estructura y sus demás proyectos se conservan.
- Los 129 archivos WebP no contienen bloques EXIF ni XMP. Se comprobaron los SHA-256 de los 149 recursos copiados: coinciden con los originales.

La eliminación de capturas anteriores afecta los archivos servidos por esta versión; no reescribe el historial Git previo. Veterinaria conserva sus capturas en revisión, accesibles solo mediante el parámetro de laboratorio existente; no forma parte del material nuevo aprobado.

## Enlaces públicos

Comprobación mediante GET de solo lectura, con HTTPS y validación normal de certificados. Los cinco sitios respondieron HTTP 200 el 16/12/2026:

| Proyecto | Sitio |
| --- | --- |
| Graan Studio | https://www.graanstudio.com.ar/ |
| ConS Pilates | https://www.conspilates.com/ |
| MUV | https://www.muvgimnasiapostural.com/ |
| Morgana | https://www.morganalaplata.com.ar/ |
| Bilancio | https://bilancio-kappa-pink.vercel.app/ |

Los enlaces se abren con `noopener noreferrer`. WhatsApp conserva el mensaje personalizado y la concordancia por tipo de solución del diseño existente; no se envían mensajes. El enlace al cotizador conserva la referencia del proyecto sin modificar su flujo.

En Morgana y Bilancio se muestra: «Desarrollado en colaboración con Tomás Terruli, bajo CAUCE | Soluciones Digitales.». Morgana conserva su carácter de demo comercial aprobada: no se presenta su sistema interno como una implementación terminada.

## Revisión de diseño y movimiento

Skills utilizadas: Emil Design Engineering, Review Animations, Mobile Native y Break UI. Se aplicaron a la incorporación de medios y contenidos, sin rediseñar los componentes aprobados.

| Before | After | Why |
| --- | --- | --- |
| Capturas pendientes y teléfono vacío en las cinco fichas | Medios públicos reales en los mismos dispositivos | Completar el trabajo sin sustituir su estructura |
| `object-cover` en dispositivos | `object-contain` | Respetar proporciones y mostrar toda la captura |
| Miniaturas con imagen de tamaño completo | WebP de 480 × 300 | Reducir transferencia sin perder calidad en su tamaño visible |
| Hover de escala en cada miniatura | Imagen estable y feedback de presión existente | Evitar movimiento decorativo y estados hover pegados en pantallas táctiles |
| Recorridos entregados como archivos, sin visor en la galería | Un visor montado al elegir escritorio o móvil | Respetar intención de reproducción, memoria y transferencia |
| Crédito de colaboración sin publicar | Crédito explícito en ambas fichas | Reconocer autoría compartida y evitar atribuciones individuales |
| Más proyectos que los supuestos por las pruebas originales | Casos de seis proyectos y catorce en el laboratorio | Verificar paginado, foco y restauración de posición con el conjunto actual |

**Veredicto de movimiento: Approve para el cambio incorporado.** El visor nuevo abre sin una animación adicional y devuelve el foco al disparador; el video nunca se inicia por hover ni por desplazamiento. Se elimina la escala decorativa de miniaturas. La perspectiva y la transición 3D de presentación ya aprobadas se conservan, incluidos sus tiempos originales; no se extiende este veredicto a una reauditoría de toda la landing. Se prueba también con movimiento reducido.

Mobile Native se aplica mediante los safe areas, scroll natural en la ficha móvil, `playsInline`, medios contenidos y objetivos táctiles de al menos 44 px en los controles nuevos. Se comprueba por emulación; queda pendiente la comprobación física de gestos y controles de video en Safari/iPhone y Android.

Break UI se aplica sobre el límite real de datos del carrusel: conjunto ampliado con catorce elementos en laboratorio, extremos, filtros, nombres y listas extensos de Bilancio, ausencia de medios aprobados en Veterinaria y error de video. No se agrega un interruptor de datos de prueba a la interfaz pública.

## Validación y capturas

Build, lint y `git diff --check` aprobados. Las 70 pruebas unitarias pasan. Se aprobaron los 60 escenarios únicos de Playwright de la configuración pública de galería, combinando el recorrido integral y las regresiones dirigidas posteriores a las correcciones. No quedan fallos nuevos pendientes. Se sincroniza el cierre completo de la ampliación y la pestaña en primer plano antes de comprobar reproducción móvil.

Las capturas se encuentran en `capturas/`: galería y cinco fichas en claro/oscuro para escritorio y celular, además de los recorridos. `auditoria/` contiene las planchas del material de origen. No se modifican reglas de negocio ni hay decisiones funcionales pendientes de aprobación en esta integración.

| Proyecto | Escritorio claro / oscuro | Celular claro / oscuro |
| --- | --- | --- |
| Graan Studio | [Claro](capturas/graan-light-1440.jpg) · [Oscuro](capturas/graan-dark-1440.jpg) | [Claro](capturas/graan-light-390.jpg) · [Oscuro](capturas/graan-dark-390.jpg) |
| ConS Pilates | [Claro](capturas/cons-light-1440.jpg) · [Oscuro](capturas/cons-dark-1440.jpg) | [Claro](capturas/cons-light-390.jpg) · [Oscuro](capturas/cons-dark-390.jpg) |
| MUV | [Claro](capturas/muv-light-1440.jpg) · [Oscuro](capturas/muv-dark-1440.jpg) | [Claro](capturas/muv-light-390.jpg) · [Oscuro](capturas/muv-dark-390.jpg) |
| Morgana | [Claro](capturas/morgana-light-1440.jpg) · [Oscuro](capturas/morgana-dark-1440.jpg) | [Claro](capturas/morgana-light-390.jpg) · [Oscuro](capturas/morgana-dark-390.jpg) |
| Bilancio | [Claro](capturas/bilancio-light-1440.jpg) · [Oscuro](capturas/bilancio-dark-1440.jpg) | [Claro](capturas/bilancio-light-390.jpg) · [Oscuro](capturas/bilancio-dark-390.jpg) |

[Comparación de las cinco fichas en ambos temas](auditoria/integracion-escritorio.jpg). El resto de las capturas incluye acciones móviles, ampliaciones y los diez recorridos; 65 imágenes de la integración en total.

Los tests de galería verifican las cinco fichas en ambos temas a 1920 × 1080, 1440 × 900, 1366 × 768, 820 × 1180, 390 × 844, 360 × 800 y 320 × 740. En escritorio se conserva el diálogo sin scroll global; si el contenido completo supera su columna, solo se desplaza la información. En móvil se permite scroll natural, sin desbordamiento horizontal.

La ampliación utiliza también la variante móvil de 457 px cuando corresponde a la densidad de pantalla. La revisión complementaria comprueba pantalla táctil con densidad 2× y texto al 200 %. Las fuentes locales Sora y Geist se confirmaron cargadas dentro de la ficha. La solicitud externa de Google Fonts que conserva el index anterior puede ser bloqueada en el entorno restringido; no impide cargar las fuentes locales del rediseño.

La inspección visual detectó que una captura móvil ampliada podía empujar su pie sobre las flechas. Se permite reducir la altura de la imagen dentro de la figura (`min-height: 0`) y se reserva el alto del pie; se agrega una comprobación geométrica entre pie y navegación. La imagen sigue mostrándose completa.

Se encontró y corrigió un problema nuevo en la primera versión del visor: el ensayo de efectos de React StrictMode liberaba las fuentes de video mientras el nodo seguía montado. Ahora se pausa durante la limpieza y solo se retiran las fuentes después de un desmontaje real; el nuevo montaje respeta la intención de reproducción. Se vuelve a comprobar reproducción efectiva de los diez recorridos, cierre, foco y error de red.

La prueba que bloquea WebM verificó también el respaldo MP4. El manejo de errores distingue el fallo de una fuente del fallo del reproductor completo: primero deja intentar el formato alternativo y recién informa el error si ambos fallan. Los diez MP4 usan H.264 High, yuv420p, 30 fps y niveles 3.1/3.2.

Las primeras ejecuciones detectaron supuestos de tests que requerían actualizarse: cantidad de proyectos, Bilancio como borrador, MUV sin imágenes y punto de medición antes de que Playwright pusiera la tarjeta en pantalla. Se corrigieron manteniendo las comprobaciones de comportamiento. No se cambió el movimiento del carrusel para satisfacer esos tests.

No se ejecutan pruebas de base de datos ni se usan cuentas de clientes. No hay modificaciones en autenticación, cotizador, administración ni worktrees de los grupos A y C. No se hacen push, merges ni despliegues.

## Reproducir

Desde el worktree principal, en `rediseno/bloque-1-identidad`:

```powershell
npm.cmd run dev -- --host 127.0.0.1 --port 5210 --strictPort
npx.cmd playwright test -c playwright.gallery.config.ts
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

Preview: http://127.0.0.1:5210/#/lab#proyectos

Auditoría reproducible del paquete original, sin modificarlo:

```powershell
node scripts/gallery-audit.mjs C:/Users/caste/Downloads/portafolio-mc-galeria/portafolio-mc-galeria
```
