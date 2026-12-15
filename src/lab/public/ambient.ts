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
