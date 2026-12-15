import { test } from "node:test";
import assert from "node:assert/strict";
import { AREAS, EDUCATION, LANGUAGES, TECH } from "../../src/lab/data/about.ts";
import { fixtureProjects } from "../../src/lab/data/fixtures.ts";
import { PROJECTS, publicProjects } from "../../src/lab/data/portfolio.ts";
import { continuousPose, ramp, RAMP_SECONDS, REST_POSE, SPEED } from "../../src/lab/public/ambient.ts";

test("la escena se mueve de forma continua, lenta y sin saltos", () => {
  // Arranca exactamente en reposo
  assert.deepEqual(continuousPose(0), REST_POSE);
  assert.equal(ramp(0), 0);
  assert.equal(ramp(RAMP_SECONDS), 1);
  // No se detiene: lejos del arranque sigue cambiando
  for (const t of [10, 60, 600, 3600]) assert.notDeepEqual(continuousPose(t), continuousPose(t + 0.5));
  // Sin saltos: entre cuadros de 1/60 s el giro cambia menos de 0,06°
  let maxStep = 0;
  for (let t = 0; t < 120; t += 1 / 60) {
    const a = continuousPose(t);
    const b = continuousPose(t + 1 / 60);
    maxStep = Math.max(maxStep, Math.abs(b.rotateY - a.rotateY), Math.abs(b.rotateX - a.rotateX));
  }
  assert.ok(maxStep < 0.06, `paso máximo ${maxStep}`);
  // Lento: velocidad angular máxima por debajo de 3,5°/s
  assert.ok(maxStep * 60 < 3.5);
  // Amplitudes chicas: nunca gira de más
  for (let t = 0; t <= 600; t += 0.25) {
    const p = continuousPose(t);
    assert.ok(Math.abs(p.rotateY - REST_POSE.rotateY) <= 21);
    assert.ok(Math.abs(p.rotateX - REST_POSE.rotateX) <= 11);
  }
  assert.ok(SPEED < 1);
});

test("los proyectos de prueba nunca forman parte de los publicables", () => {
  const fx = fixtureProjects();
  assert.equal(fx.length, 8);
  assert.ok(fx.every((p) => p.images.length === 0 && p.name.startsWith("Proyecto de prueba")));
  const ids = new Set(PROJECTS.map((p) => p.id));
  assert.ok(fx.every((p) => !ids.has(p.id)));
  assert.ok(publicProjects().every((p) => !p.id.startsWith("prueba-")));
  // Con la muestra, el orden editorial deja los reales primero
  const mixed = publicProjects([...PROJECTS, ...fx]);
  assert.equal(mixed.length, publicProjects().length + 8);
  assert.deepEqual(mixed.slice(0, publicProjects().length).map((p) => p.id), publicProjects().map((p) => p.id));
});

test("formación, idiomas, áreas y tecnologías según lo aprobado", () => {
  assert.equal(EDUCATION[0].title, "Ingeniería en Sistemas de Información");
  assert.equal(EDUCATION[1].title, "Técnica en Programación");
  assert.deepEqual(
    LANGUAGES.map((l) => `${l.name}/${l.level}`),
    ["Español/Nativo", "Inglés/Intermedio", "Italiano/Básico"],
  );
  assert.equal(AREAS.length, 5);
  assert.deepEqual(
    TECH.map((g) => g.title),
    [
      "Lenguajes",
      "Frontend",
      "Backend",
      "Bases de datos",
      "Autenticación y seguridad",
      "Integraciones",
      "Infraestructura y despliegue",
      "Pruebas y calidad",
      "Diseño y producto digital",
    ],
  );
  const all = TECH.flatMap((g) => g.items);
  assert.equal(new Set(all).size, all.length, "sin tecnologías repetidas");
  // No se perdió ninguna de las verificadas en el bloque anterior
  for (const t of ["TypeScript", "C#", "React", "Next.js", "ASP.NET Core", "PostgreSQL", "Prisma", "Supabase Auth", "Row Level Security", "Mercado Pago API", "Playwright", "Vitest", "Docker", "GitHub Actions"])
    assert.ok(all.includes(t), t);
});
