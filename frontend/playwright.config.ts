import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 30000,
  reporter: [['html', { outputFolder: 'playwright-report' }], ['list']],

  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
    // Block service workers so they don't cache pages between tests
    serviceWorkers: 'block',
  },

  // Automatically start a clean test server — no stale chunks, no turbopack, SW disabled
  webServer: {
    command: 'npm run dev:test',
    url: 'http://localhost:3000',
    reuseExistingServer: true, // reuse if already running (user starts manually)
    timeout: 120000,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], serviceWorkers: 'block' },
    },
    {
      name: 'mobile-android',
      use: { ...devices['Pixel 5'], serviceWorkers: 'block' },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], serviceWorkers: 'block' },
    },
    {
      name: 'edge',
      use: { ...devices['Desktop Edge'], serviceWorkers: 'block' },
    },
  ],
});
