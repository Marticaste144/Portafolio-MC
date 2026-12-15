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

/** Pose de reposo: la misma con la que la escena se ve quieta. */
export const REST_POSE: Pose = ambientPose(0);

/**
 * Factor de velocidad del recorrido ambiental. Menor que 1 = más lento.
 * Con 0,7 el período más corto (5,1 s) pasa a ~7,3 s y el principal a ~27 s:
 * un balanceo lento, sin ciclos perceptibles.
 */
export const SPEED = 0.7;
/** Segundos que tarda el movimiento en alcanzar su amplitud completa. */
export const RAMP_SECONDS = 4;

/** Rampa suave (smoothstep): 0 → 1 sin saltos de velocidad al arrancar. */
export function ramp(t: number): number {
  if (t <= 0) return 0;
  if (t >= RAMP_SECONDS) return 1;
  const x = t / RAMP_SECONDS;
  return x * x * (3 - 2 * x);
}

/**
 * Movimiento continuo: pose en el segundo `t` de movimiento acumulado.
 * Arranca desde el reposo con una rampa y después no se detiene ni se repite
 * de forma perceptible. El tiempo lo acumula la escena: al salir de pantalla
 * o al ocultar la pestaña se congela y al volver continúa desde el mismo punto.
 */
export function continuousPose(t: number): Pose {
  const k = ramp(t);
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
