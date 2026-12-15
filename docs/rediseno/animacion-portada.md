# Animación continua de la portada y WCAG 2.2.2

## Qué se pidió

La escena de cristal de la portada se mueve **siempre**: de forma automática, lenta y continua, sin cortes entre ciclos, sin depender del cursor y sin botón de pausa ni ningún control flotante equivalente. Respeta `prefers-reduced-motion`.

## Cómo está hecho

- `continuousPose(t)` en [src/lab/public/ambient.ts](../../src/lab/public/ambient.ts) suma senos de períodos distintos (no repiten un ciclo visible). Arranca desde la pose de reposo con una rampa suave de 4 s, así la primera vista no salta. Velocidad máxima medida en las pruebas: menos de 3,5 °/s.
- [HeroScene.tsx](../../src/lab/public/HeroScene.tsx) acumula el tiempo cuadro a cuadro (con un tope de 50 ms por cuadro, así volver a la pestaña no produce un salto).
- La animación **se detiene sola sin que se note** cuando la escena no está en pantalla (IntersectionObserver) o la pestaña está oculta, y retoma desde la misma pose. Ahorra batería y procesador y nadie ve el corte.
- Con movimiento reducido, la escena queda quieta en la pose de reposo.
- No responde al cursor: pasar el puntero por encima no lo frena ni lo cambia.

Las pruebas lo cubren: `tests/unit/landing-data.test.ts` (continuidad, velocidad, amplitudes) y `tests/e2e/landing.spec.ts` (se mueve sola, sigue con el cursor encima, se pausa fuera de pantalla y retoma desde la misma pose, sin control de pausa, quieta con movimiento reducido).

## La incompatibilidad

El criterio **WCAG 2.2.2 «Pausar, detener, ocultar» (nivel A)** pide que todo movimiento que empiece solo, dure más de 5 segundos y se muestre junto a otro contenido tenga un mecanismo para pausarlo, detenerlo u ocultarlo, salvo que sea esencial.

La escena es decorativa y se muestra junto al título y los botones, así que **un movimiento continuo sin control no cumple 2.2.2**. `prefers-reduced-motion` ayuda mucho, pero no cuenta como el mecanismo que pide el criterio, porque depende de una configuración del sistema que mucha gente no conoce.

No modifiqué el comportamiento aprobado. Lo dejo documentado para que decidas.

## Alternativas

| Opción | Qué cambia | Cumple 2.2.2 | Efecto en el diseño |
| --- | --- | --- | --- |
| A. Como está | Movimiento continuo; se respeta el movimiento reducido; se pausa fuera de pantalla | No | Ninguno |
| B. Control de texto dentro del contenido | Un enlace discreto «Detener animación», en el pie o debajo de la escena, sin forma de botón flotante. La elección se recuerda | Sí | Mínimo: una línea de texto fuera del hero |
| C. Detener tras un tiempo | Se mueve 5 s o más y se asienta en reposo. Vuelve a moverse al pasar el cursor o al volver a la sección | Sí (si se detiene antes de los 5 s) | El hero deja de estar en movimiento permanente |
| D. Movimiento casi imperceptible | Bajar amplitud y velocidad a un nivel ambiental | Discutible: el criterio no tiene umbral de amplitud | Menos presencia de la escena |

**Recomendación:** B, porque conserva el movimiento continuo tal como está aprobado y cumple el nivel A con un control que no es un botón flotante. Si preferís no sumar ningún control, A es aceptable para el laboratorio, pero lo marcaría como deuda de accesibilidad antes de publicar.
