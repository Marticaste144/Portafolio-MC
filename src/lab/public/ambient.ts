/**
 * Movimiento ambiental de la escena de portada.
 *
 * Cada eje suma dos senos de períodos que no son múltiplos entre sí: el
 * recorrido es continuo (sin saltos de ciclo) y no se repite de forma
 * perceptible. Amplitudes chicas para que nunca dificulte la lectura.
 */
export const BASE_X = 7;
export const BASE_Y = -20;
const TAU = Math.PI * 2;

export interface Pose {
  rotateY: number;
  rotateX: number;
  originX: number;
  originY: number;
  cubeY: number;
  cubeX: number;
}

/** Pose de la escena en el segundo `t` desde que empezó a moverse. */
export function ambientPose(t: number): Pose {
  const s = (period: number, phase = 0) => Math.sin((TAU * t) / period + phase);
  return {
    rotateY: BASE_Y + 8 * s(19) + 2.4 * s(7.7, 0.6),
    rotateX: BASE_X + 4.2 * s(23, 1.3) + 1.1 * s(9.1),
    originX: 50 + 6 * s(29),
    originY: 45 + 4 * s(31, 2),
    cubeY: 38 + 24 * s(17, 0.4) + 8 * s(6.3),
    cubeX: -24 + 12 * s(13) + 4 * s(5.1, 1),
  };
}

/**
 * WCAG 2.2.2 (Pausar, detener, ocultar): el movimiento que empieza solo y dura
 * más de 5 segundos necesita un control para detenerlo. En lugar de un botón,
 * la escena se mueve durante MOTION_SECONDS (< 5 s) y se asienta en su pose de
 * reposo. Vuelve a moverse solo cuando la portada sale de pantalla y vuelve a
 * entrar (otra pasada de menos de 5 s). Con movimiento reducido no se mueve.
 */
export const MOTION_SECONDS = 4.8;
/** El recorrido ambiental se acelera para que la pasada corta se perciba. */
const SPEED = 2.4;

/** Pose de reposo: la misma con la que la escena se ve quieta. */
export const REST_POSE: Pose = ambientPose(0);

/** Envolvente suave: 0 al inicio y al final, sin saltos de velocidad. */
export function envelope(t: number): number {
  if (t <= 0 || t >= MOTION_SECONDS) return 0;
  const s = Math.sin((Math.PI * t) / MOTION_SECONDS);
  return s * s;
}

/** Pose en el segundo `t` de una pasada; fuera de la pasada, reposo exacto. */
export function settlingPose(t: number): Pose {
  const k = envelope(t);
  const p = ambientPose(t * SPEED);
  const mix = (key: keyof Pose) => REST_POSE[key] + (p[key] - REST_POSE[key]) * k;
  return {
    rotateY: mix("rotateY"),
    rotateX: mix("rotateX"),
    originX: mix("originX"),
    originY: mix("originY"),
    cubeY: mix("cubeY"),
    cubeX: mix("cubeX"),
  };
}
