import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 2,
  use: {
    baseURL: 'http://localhost:43731',
    channel: process.env.ROADVISION_BROWSER_CHANNEL || undefined,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host localhost --port 43731 --strictPort',
    url: 'http://localhost:43731',
    reuseExistingServer: !process.env.CI,
  },
});
