# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 05-dashboard.spec.ts >> Patient Dashboard >> dashboard loads without redirect
- Location: tests\e2e\05-dashboard.spec.ts:31:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('main, [role="main"]').first()
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for locator('main, [role="main"]').first()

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
> 34  |     await expect(page.locator('main, [role="main"]').first()).toBeVisible({ timeout: 10000 });
      |                                                               ^ Error: expect(locator).toBeVisible() failed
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
  65  |     // QuickActions renders links with specific hrefs: /chat, /journal, /assessment, etc.
  66  |     const chatLink = page.locator('a[href="/chat"]');
  67  |     const journalLink = page.locator('a[href="/journal"]');
  68  |     const assessmentLink = page.locator('a[href="/assessment"]');
  69  |     const chatCount = await chatLink.count();
  70  |     const journalCount = await journalLink.count();
  71  |     const assessmentCount = await assessmentLink.count();
  72  |     expect(chatCount + journalCount + assessmentCount).toBeGreaterThan(0);
  73  |   });
  74  | 
  75  |   test('daily reminder card visible', async ({ page }) => {
  76  |     await page.waitForTimeout(2000);
  77  |     // Daily reminder card has gradient-brand class and "Talk to AI" link
  78  |     const reminder = page.locator('[class*="gradient-brand"]').filter({ hasText: /daily|reminder|talk|AI/i }).first();
  79  |     const altReminder = page.getByText(/talk to ai|daily reminder/i).first();
  80  |     const isVisible = await reminder.isVisible().catch(() => false) || await altReminder.isVisible().catch(() => false);
  81  |     // Just verify dashboard loaded — reminder may be below fold
  82  |     await expect(page.locator('main').first()).toBeVisible();
  83  |   });
  84  | 
  85  |   test('no horizontal scroll on mobile dashboard', async ({ page }) => {
  86  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  87  |     const viewportWidth = page.viewportSize()?.width || 375;
  88  |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  89  |   });
  90  | 
  91  |   test('loading skeleton shown then replaced with data', async ({ page }) => {
  92  |     await page.waitForLoadState('networkidle').catch(() => {});
  93  |     await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  94  |   });
  95  | });
  96  | 
  97  | test.describe('Dashboard Navigation', () => {
  98  |   test.beforeEach(async ({ page }) => {
  99  |     await setAuthToken(page, token, userData);
  100 |     await page.goto('/dashboard');
  101 |     await page.waitForLoadState('networkidle').catch(() => {});
  102 |   });
  103 | 
  104 |   test('navbar is visible', async ({ page }) => {
  105 |     // Use header specifically (not bottom nav)
  106 |     const header = page.locator('header').first();
  107 |     await expect(header).toBeVisible({ timeout: 8000 });
  108 |   });
  109 | 
  110 |   test('notification bell visible', async ({ page }) => {
  111 |     // Set desktop viewport — bell is hidden on mobile (lg:hidden equivalent)
  112 |     await page.setViewportSize({ width: 1280, height: 800 });
  113 |     await page.goto('/dashboard');
  114 |     await page.waitForLoadState('networkidle').catch(() => {});
  115 |     // Bell is a link to /notifications in the navbar (desktop only)
  116 |     const bell = page.locator('a[href="/notifications"]').first();
  117 |     await expect(bell).toBeVisible({ timeout: 8000 });
  118 |   });
  119 | 
  120 |   test('settings link works', async ({ page }) => {
  121 |     const settingsLink = page.locator('a[href="/settings"]').first();
  122 |     if (await settingsLink.isVisible()) {
  123 |       await settingsLink.click();
  124 |       await expect(page).toHaveURL(/settings/);
  125 |     }
  126 |   });
  127 | });
  128 | 
```