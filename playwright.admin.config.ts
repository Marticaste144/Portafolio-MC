import { defineConfig } from '@playwright/test';
export default defineConfig({
  outputDir: 'test-results/admin-a',
  testDir: './tests/admin', testMatch: '**/*.spec.ts',
  timeout: 45000, expect: { timeout: 8000 }, workers: 2, fullyParallel: false,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:5206', channel: 'chrome', viewport: { width: 1440, height: 900 }, trace: 'retain-on-failure' },
  webServer: { command: 'npx vite --host 127.0.0.1 --port 5206 --strictPort', url: 'http://127.0.0.1:5206/admin-preview.html', reuseExistingServer: true },
});
