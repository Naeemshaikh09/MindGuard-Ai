# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 05-dashboard.spec.ts >> Patient Dashboard >> daily reminder card visible
- Location: tests\e2e\05-dashboard.spec.ts:70:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  getByText(/daily reminder|feelings|valid|care|wellness/i).first()
Expected: visible
Received: hidden
Timeout:  8000ms

Call log:
  - Expect "toBeVisible" with timeout 8000ms
  - waiting for getByText(/daily reminder|feelings|valid|care|wellness/i).first()
    11 × locator resolved to <span class="text-[9px] text-slate-400 leading-tight hidden sm:block">Plus & Care plans</span>
       - unexpected value "hidden"

```

# Test source

```ts
  1   | /**
  2   |  * E2E — Patient Dashboard
  3   |  * Phase 3 UI/UX: dashboard cards, wellness score, quick actions, mood log
  4   |  */
  5   | 
  6   | import { test, expect } from '@playwright/test';
  7   | import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';
  8   | 
  9   | let user = testUser();
  10  | let token = '';
  11  | let userData = {};
  12  | 
  13  | test.beforeAll(async () => {
  14  |   const result = await registerViaAPI(user.displayName, user.password);
  15  |   token = result.token;
  16  |   userData = result.user;
  17  | });
  18  | 
  19  | test.afterAll(async () => {
  20  |   await deleteViaAPI(token);
  21  | });
  22  | 
  23  | test.describe('Patient Dashboard', () => {
  24  |   test.beforeEach(async ({ page }) => {
  25  |     // Set token BEFORE navigation — addInitScript runs before page load
  26  |     await setAuthToken(page, token, userData);
  27  |     await page.goto('/dashboard');
  28  |     await page.waitForLoadState('networkidle').catch(() => {});
  29  |   });
  30  | 
  31  |   test('dashboard loads without redirect', async ({ page }) => {
  32  |     // Should stay on dashboard (not redirect to login)
  33  |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  34  |     await expect(page.locator('main, [role="main"]').first()).toBeVisible({ timeout: 10000 });
  35  |   });
  36  | 
  37  |   test('user greeting visible', async ({ page }) => {
  38  |     const greeting = page.getByText(/good morning|good afternoon|good evening/i);
  39  |     await expect(greeting).toBeVisible({ timeout: 10000 });
  40  |   });
  41  | 
  42  |   test('stat cards visible', async ({ page }) => {
  43  |     // Wait for data to load
  44  |     await page.waitForTimeout(2000);
  45  |     const cards = page.locator('[class*="card"]');
  46  |     const count = await cards.count();
  47  |     expect(count).toBeGreaterThan(0);
  48  |   });
  49  | 
  50  |   test('wellness score bar visible', async ({ page }) => {
  51  |     await page.waitForTimeout(2000);
  52  |     const wellnessBar = page.locator('[class*="gradient-brand"], [class*="progress"], h1, [class*="wellness"]').first();
  53  |     await expect(wellnessBar).toBeVisible({ timeout: 8000 });
  54  |   });
  55  | 
  56  |   test('mood log card visible', async ({ page }) => {
  57  |     await page.waitForTimeout(2000);
  58  |     // Look for mood-related text broadly
  59  |     const moodCard = page.getByText(/mood|feeling|log/i).first();
  60  |     await expect(moodCard).toBeVisible({ timeout: 8000 });
  61  |   });
  62  | 
  63  |   test('quick actions visible', async ({ page }) => {
  64  |     await page.waitForTimeout(2000);
  65  |     const quickActions = page.getByRole('link', { name: /chat|journal|assessment|book|talk/i });
  66  |     const count = await quickActions.count();
  67  |     expect(count).toBeGreaterThan(0);
  68  |   });
  69  | 
  70  |   test('daily reminder card visible', async ({ page }) => {
  71  |     await page.waitForTimeout(2000);
  72  |     const reminder = page.getByText(/daily reminder|feelings|valid|care|wellness/i).first();
> 73  |     await expect(reminder).toBeVisible({ timeout: 8000 });
      |                            ^ Error: expect(locator).toBeVisible() failed
  74  |   });
  75  | 
  76  |   test('no horizontal scroll on mobile dashboard', async ({ page }) => {
  77  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  78  |     const viewportWidth = page.viewportSize()?.width || 375;
  79  |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  80  |   });
  81  | 
  82  |   test('loading skeleton shown then replaced with data', async ({ page }) => {
  83  |     await page.waitForLoadState('networkidle').catch(() => {});
  84  |     await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  85  |   });
  86  | });
  87  | 
  88  | test.describe('Dashboard Navigation', () => {
  89  |   test.beforeEach(async ({ page }) => {
  90  |     await setAuthToken(page, token, userData);
  91  |     await page.goto('/dashboard');
  92  |     await page.waitForLoadState('networkidle').catch(() => {});
  93  |   });
  94  | 
  95  |   test('navbar is visible', async ({ page }) => {
  96  |     const navbar = page.locator('header, nav').first();
  97  |     await expect(navbar).toBeVisible({ timeout: 8000 });
  98  |   });
  99  | 
  100 |   test('notification bell visible', async ({ page }) => {
  101 |     // Bell link or button
  102 |     const bell = page.locator('a[href="/notifications"]').first();
  103 |     await expect(bell).toBeVisible({ timeout: 8000 });
  104 |   });
  105 | 
  106 |   test('settings link works', async ({ page }) => {
  107 |     const settingsLink = page.locator('a[href="/settings"]').first();
  108 |     if (await settingsLink.isVisible()) {
  109 |       await settingsLink.click();
  110 |       await expect(page).toHaveURL(/settings/);
  111 |     }
  112 |   });
  113 | });
  114 | 
```