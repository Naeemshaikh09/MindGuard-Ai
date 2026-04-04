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
    baseURL: 'http://127.0.0.1:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
    serviceWorkers: 'block',
  },

  // Auto-start both backend and frontend — reuse if already running
  webServer: [
    {
      command: 'npm run dev:test',
      cwd: '../backend',
      url: 'http://127.0.0.1:5000/api/health',
      reuseExistingServer: true,
      timeout: 120000,
    },
    {
      command: 'npm run dev:test',
      cwd: '.',
      url: 'http://127.0.0.1:3000',
      reuseExistingServer: true,
      timeout: 120000,
    },
  ],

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
