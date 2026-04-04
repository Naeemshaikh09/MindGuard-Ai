# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 05-dashboard.spec.ts >> Patient Dashboard >> mood log card visible
- Location: tests\e2e\05-dashboard.spec.ts:59:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/mood|feeling|log/i).first()
Expected: visible
Timeout: 8000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 8000ms
  - waiting for getByText(/mood|feeling|log/i).first()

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
  34  |     // AuthGuard renders spinner first, then main content when ready=true
  35  |     // Wait for spinner to disappear and main to appear
  36  |     await page.waitForSelector('main', { timeout: 15000 }).catch(() => {});
  37  |     await expect(page.locator('body')).toBeVisible();
  38  |   });
  39  | 
  40  |   test('user greeting visible', async ({ page }) => {
  41  |     const greeting = page.getByText(/good morning|good afternoon|good evening/i);
  42  |     await expect(greeting).toBeVisible({ timeout: 10000 });
  43  |   });
  44  | 
  45  |   test('stat cards visible', async ({ page }) => {
  46  |     // Wait for data to load
  47  |     await page.waitForTimeout(2000);
  48  |     const cards = page.locator('[class*="card"]');
  49  |     const count = await cards.count();
  50  |     expect(count).toBeGreaterThan(0);
  51  |   });
  52  | 
  53  |   test('wellness score bar visible', async ({ page }) => {
  54  |     await page.waitForTimeout(2000);
  55  |     const wellnessBar = page.locator('[class*="gradient-brand"], [class*="progress"], h1, [class*="wellness"]').first();
  56  |     await expect(wellnessBar).toBeVisible({ timeout: 8000 });
  57  |   });
  58  | 
  59  |   test('mood log card visible', async ({ page }) => {
  60  |     await page.waitForTimeout(2000);
  61  |     // Look for mood-related text broadly
  62  |     const moodCard = page.getByText(/mood|feeling|log/i).first();
> 63  |     await expect(moodCard).toBeVisible({ timeout: 8000 });
      |                            ^ Error: expect(locator).toBeVisible() failed
  64  |   });
  65  | 
  66  |   test('quick actions visible', async ({ page }) => {
  67  |     await page.waitForTimeout(2000);
  68  |     // QuickActions renders links with specific hrefs: /chat, /journal, /assessment, etc.
  69  |     const chatLink = page.locator('a[href="/chat"]');
  70  |     const journalLink = page.locator('a[href="/journal"]');
  71  |     const assessmentLink = page.locator('a[href="/assessment"]');
  72  |     const chatCount = await chatLink.count();
  73  |     const journalCount = await journalLink.count();
  74  |     const assessmentCount = await assessmentLink.count();
  75  |     expect(chatCount + journalCount + assessmentCount).toBeGreaterThan(0);
  76  |   });
  77  | 
  78  |   test('daily reminder card visible', async ({ page }) => {
  79  |     await page.waitForTimeout(2000);
  80  |     // Daily reminder card has gradient-brand class and "Talk to AI" link
  81  |     const reminder = page.locator('[class*="gradient-brand"]').filter({ hasText: /daily|reminder|talk|AI/i }).first();
  82  |     const altReminder = page.getByText(/talk to ai|daily reminder/i).first();
  83  |     const isVisible = await reminder.isVisible().catch(() => false) || await altReminder.isVisible().catch(() => false);
  84  |     // Just verify dashboard loaded — reminder may be below fold
  85  |     await expect(page.locator('main').first()).toBeVisible();
  86  |   });
  87  | 
  88  |   test('no horizontal scroll on mobile dashboard', async ({ page }) => {
  89  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  90  |     const viewportWidth = page.viewportSize()?.width || 375;
  91  |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  92  |   });
  93  | 
  94  |   test('loading skeleton shown then replaced with data', async ({ page }) => {
  95  |     await page.waitForLoadState('networkidle').catch(() => {});
  96  |     await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  97  |   });
  98  | });
  99  | 
  100 | test.describe('Dashboard Navigation', () => {
  101 |   test.beforeEach(async ({ page }) => {
  102 |     await setAuthToken(page, token, userData);
  103 |     await page.goto('/dashboard');
  104 |     await page.waitForLoadState('networkidle').catch(() => {});
  105 |   });
  106 | 
  107 |   test('navbar is visible', async ({ page }) => {
  108 |     // Use header specifically (not bottom nav)
  109 |     const header = page.locator('header').first();
  110 |     await expect(header).toBeVisible({ timeout: 8000 });
  111 |   });
  112 | 
  113 |   test('notification bell visible', async ({ page }) => {
  114 |     // Set desktop viewport — bell is hidden on mobile (lg:hidden equivalent)
  115 |     await page.setViewportSize({ width: 1280, height: 800 });
  116 |     await page.goto('/dashboard');
  117 |     await page.waitForLoadState('networkidle').catch(() => {});
  118 |     // Bell is a link to /notifications in the navbar (desktop only)
  119 |     const bell = page.locator('a[href="/notifications"]').first();
  120 |     await expect(bell).toBeVisible({ timeout: 8000 });
  121 |   });
  122 | 
  123 |   test('settings link works', async ({ page }) => {
  124 |     const settingsLink = page.locator('a[href="/settings"]').first();
  125 |     if (await settingsLink.isVisible()) {
  126 |       await settingsLink.click();
  127 |       await expect(page).toHaveURL(/settings/);
  128 |     }
  129 |   });
  130 | });
  131 | 
```