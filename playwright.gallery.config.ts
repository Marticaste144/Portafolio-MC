import { defineConfig } from "@playwright/test";

/** Revisión pública de la galería contra la preview aislada del rediseño. */
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: ["proyectos.spec.ts", "carrusel.spec.ts", "gallery-media.spec.ts", "landing.spec.ts"],
  timeout: 90_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:5210/",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
    trace: "retain-on-failure",
  },
});
