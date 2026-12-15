import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({
  ...base,
  outputDir: 'test-results/regression-a',
  use: { ...base.use, baseURL: 'http://127.0.0.1:5207/' },
  webServer: { ...base.webServer, command: 'npx vite --host 127.0.0.1 --port 5207 --strictPort', url: 'http://127.0.0.1:5207/', reuseExistingServer: false },
});
