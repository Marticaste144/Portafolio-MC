import { test } from "node:test";
import assert from "node:assert/strict";
import { AREAS, EDUCATION, LANGUAGES, TECH } from "../../src/lab/data/about.ts";
import { fixtureProjects } from "../../src/lab/data/fixtures.ts";
import { PROJECTS, publicProjects } from "../../src/lab/data/portfolio.ts";
import { envelope, MOTION_SECONDS, REST_POSE, settlingPose } from "../../src/lab/public/ambient.ts";

test("la escena se mueve menos de 5 s y termina exactamente en reposo (WCAG 2.2.2)", () => {
  assert.ok(MOTION_SECONDS < 5);
  assert.deepEqual(settlingPose(0), REST_POSE);
  assert.deepEqual(settlingPose(MOTION_SECONDS), REST_POSE);
  assert.deepEqual(settlingPose(MOTION_SECONDS + 10), REST_POSE);
  const mid = settlingPose(MOTION_SECONDS / 2);
  assert.notDeepEqual(mid, REST_POSE);
  // Envolvente continua: arranca y termina en 0, sin saltos
  assert.equal(envelope(0), 0);
  assert.ok(envelope(MOTION_SECONDS - 0.01) < 0.001);
  for (let t = 0; t < MOTION_SECONDS; t += 0.05) assert.ok(Math.abs(envelope(t + 0.05) - envelope(t)) < 0.06);
  // Amplitudes chicas: nunca gira de más
  for (let t = 0; t <= MOTION_SECONDS; t += 0.1) {
    const p = settlingPose(t);
    assert.ok(Math.abs(p.rotateY - REST_POSE.rotateY) <= 10.5);
    assert.ok(Math.abs(p.rotateX - REST_POSE.rotateX) <= 5.5);
  }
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
