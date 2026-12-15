import { defineConfig } from "@playwright/test";

/**
 * Integración contra el entorno LOCAL real (npm run local:up): Postgres, Auth y
 * API REST en contenedores de esta máquina, sin simulaciones. Usa .env.local
 * (lo genera local:up) y el Vite de desarrollo en el puerto 5199.
 *
 * Las pruebas crean cuentas y solicitudes temporales marcadas como
 * «@pruebas-locales.test» / «Prueba local» y las borran al terminar.
 * Nunca apunta a un proyecto remoto: si .env.local no apunta a 127.0.0.1, se
 * detienen antes de empezar.
 */
export default defineConfig({
  testDir: "tests/local",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5199/",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npx vite --port 5199 --strictPort",
    url: "http://localhost:5199/",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
