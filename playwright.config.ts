import { defineConfig } from "@playwright/test";

/**
 * Pruebas de extremo a extremo de la nueva versión (laboratorio #/lab).
 * Usa el Chrome instalado en la máquina (channel "chrome"): no descarga
 * navegadores. Levanta Vite en el puerto 5199, o reutiliza uno abierto.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5199/",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npx vite --port 5199 --strictPort",
    url: "http://localhost:5199/",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
