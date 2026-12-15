import { defineConfig } from "@playwright/test";

/**
 * Seguridad del build real: sirve dist/ con los encabezados de vercel.json
 * (vite preview) y verifica la política de contenido en el navegador.
 * Requiere `npm run build` antes (lo hace `npm run test:security`).
 */
export default defineConfig({
  testDir: "tests/security",
  timeout: 60_000,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:5197/", channel: "chrome", viewport: { width: 1440, height: 900 } },
  webServer: {
    command: "npx vite preview --port 5197 --strictPort",
    url: "http://localhost:5197/",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
