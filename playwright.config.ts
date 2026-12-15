import { defineConfig } from "@playwright/test";

/**
 * Pruebas de extremo a extremo de la nueva versión (laboratorio #/lab).
 * Usa el Chrome instalado en la máquina (channel "chrome"): no descarga
 * navegadores. Levanta su propio Vite en el puerto 5198 (el 5199 queda para
 * revisar a mano) con una configuración de Auth FICTICIA: la dirección no
 * existe y todas las respuestas de Auth se simulan en las pruebas con
 * page.route. Nunca apunta a un proyecto real.
 *
 * El envío del cotizador queda habilitado, pero su base apunta a una dirección
 * inexistente: las pruebas simulan /api/solicitudes con page.route y, si alguna
 * no lo hiciera, el envío falla en lugar de escribir en el entorno local
 * (npm run local:up). Las pruebas contra Supabase real están en tests/local.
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
    env: {
      VITE_SUPABASE_URL: E2E_AUTH_URL,
      VITE_SUPABASE_ANON_KEY: "clave-publica-ficticia-e2e",
      VITE_INTAKE_ENABLED: "true",
      VITE_TURNSTILE_SITE_KEY: "",
      SUPABASE_REST_URL: "http://127.0.0.1:9",
      SUPABASE_SERVICE_ROLE_KEY: "clave-ficticia-e2e",
      INTAKE_ORIGIN_SALT: "sal-ficticia-e2e",
      MC_LOCAL_AUTH_URL: "",
      MC_LOCAL_REST_URL: "",
    },
    timeout: 60_000,
  },
});
