# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 05-dashboard.spec.ts >> Patient Dashboard >> quick actions visible
- Location: tests\e2e\05-dashboard.spec.ts:63:7

# Error details

```
Error: expect(received).toBeGreaterThan(expected)

Expected: > 0
Received:   0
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
  65  |     // QuickActions has links: Chat, Journal, Assessment, Vent, Meditate, Groups, Progress, Therapist
  66  |     const quickActions = page.locator('[class*="card"] a[href="/chat"], [class*="card"] a[href="/journal"], [class*="card"] a[href="/assessment"]');
  67  |     const count = await quickActions.count();
> 68  |     expect(count).toBeGreaterThan(0);
      |                   ^ Error: expect(received).toBeGreaterThan(expected)
  69  |   });
  70  | 
  71  |   test('daily reminder card visible', async ({ page }) => {
  72  |     await page.waitForTimeout(2000);
  73  |     // Daily reminder card has gradient-brand class and "Talk to AI" link
  74  |     const reminder = page.locator('[class*="gradient-brand"]').filter({ hasText: /daily|reminder|talk|AI/i }).first();
  75  |     const altReminder = page.getByText(/talk to ai|daily reminder/i).first();
  76  |     const isVisible = await reminder.isVisible().catch(() => false) || await altReminder.isVisible().catch(() => false);
  77  |     // Just verify dashboard loaded — reminder may be below fold
  78  |     await expect(page.locator('main').first()).toBeVisible();
  79  |   });
  80  | 
  81  |   test('no horizontal scroll on mobile dashboard', async ({ page }) => {
  82  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  83  |     const viewportWidth = page.viewportSize()?.width || 375;
  84  |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  85  |   });
  86  | 
  87  |   test('loading skeleton shown then replaced with data', async ({ page }) => {
  88  |     await page.waitForLoadState('networkidle').catch(() => {});
  89  |     await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  90  |   });
  91  | });
  92  | 
  93  | test.describe('Dashboard Navigation', () => {
  94  |   test.beforeEach(async ({ page }) => {
  95  |     await setAuthToken(page, token, userData);
  96  |     await page.goto('/dashboard');
  97  |     await page.waitForLoadState('networkidle').catch(() => {});
  98  |   });
  99  | 
  100 |   test('navbar is visible', async ({ page }) => {
  101 |     // Use header specifically (not bottom nav)
  102 |     const header = page.locator('header').first();
  103 |     await expect(header).toBeVisible({ timeout: 8000 });
  104 |   });
  105 | 
  106 |   test('notification bell visible', async ({ page }) => {
  107 |     // Bell link or button
  108 |     const bell = page.locator('a[href="/notifications"]').first();
  109 |     await expect(bell).toBeVisible({ timeout: 8000 });
  110 |   });
  111 | 
  112 |   test('settings link works', async ({ page }) => {
  113 |     const settingsLink = page.locator('a[href="/settings"]').first();
  114 |     if (await settingsLink.isVisible()) {
  115 |       await settingsLink.click();
  116 |       await expect(page).toHaveURL(/settings/);
  117 |     }
  118 |   });
  119 | });
  120 | 
```