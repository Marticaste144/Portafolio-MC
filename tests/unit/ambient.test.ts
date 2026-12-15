import { test } from "node:test";
import assert from "node:assert/strict";
import { ambientPose, BASE_X, BASE_Y } from "../../src/lab/public/ambient.ts";

test("el movimiento ambiental es continuo: sin saltos entre cuadros", () => {
  const dt = 1 / 60;
  let prev = ambientPose(0);
  for (let t = dt; t < 600; t += dt) {
    const p = ambientPose(t);
    assert.ok(Math.abs(p.rotateY - prev.rotateY) < 0.1, `salto en rotateY a los ${t.toFixed(2)} s`);
    assert.ok(Math.abs(p.rotateX - prev.rotateX) < 0.1, `salto en rotateX a los ${t.toFixed(2)} s`);
    assert.ok(Math.abs(p.cubeY - prev.cubeY) < 0.5);
    prev = p;
  }
});

test("las inclinaciones son sutiles: nunca se alejan más de 11° de la pose base", () => {
  for (let t = 0; t < 600; t += 0.25) {
    const p = ambientPose(t);
    assert.ok(Math.abs(p.rotateY - BASE_Y) <= 10.4 + 1e-9);
    assert.ok(Math.abs(p.rotateX - BASE_X) <= 5.3 + 1e-9);
  }
});

test("no se repite en un ciclo corto perceptible", () => {
  for (const period of [7.7, 9.1, 13, 17, 19, 23]) {
    const a = ambientPose(5);
    const b = ambientPose(5 + period);
    assert.ok(Math.abs(a.rotateY - b.rotateY) + Math.abs(a.rotateX - b.rotateX) > 0.05);
  }
});
