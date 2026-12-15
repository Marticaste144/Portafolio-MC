import { defineConfig } from "@playwright/test";

/**
 * Pruebas de extremo a extremo de la nueva versión (laboratorio #/lab).
 * Usa el Chrome instalado en la máquina (channel "chrome"): no descarga
 * navegadores. Levanta su propio Vite en el puerto 5198 (el 5199 queda para
 * revisar a mano) con una configuración de Auth FICTICIA: la dirección no
 * existe y todas las respuestas de Auth se simulan en las pruebas con
 * page.route. Nunca apunta a un proyecto real.
 */
export const E2E_AUTH_URL = "http://127.0.0.1:54399";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5198/",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npx vite --port 5198 --strictPort",
    url: "http://localhost:5198/",
    reuseExistingServer: true,
    env: { VITE_SUPABASE_URL: E2E_AUTH_URL, VITE_SUPABASE_ANON_KEY: "clave-publica-ficticia-e2e" },
    timeout: 60_000,
  },
});
