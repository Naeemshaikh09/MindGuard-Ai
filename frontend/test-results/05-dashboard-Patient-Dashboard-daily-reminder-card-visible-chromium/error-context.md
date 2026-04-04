# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 05-dashboard.spec.ts >> Patient Dashboard >> daily reminder card visible
- Location: tests\e2e\05-dashboard.spec.ts:65:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/daily reminder|your feelings|take.*care/i)
Expected: visible
Timeout: 8000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 8000ms
  - waiting for getByText(/daily reminder|your feelings|take.*care/i)

```

# Test source

```ts
  1   | /**
  2   |  * E2E — Patient Dashboard
  3   |  * Phase 3 UI/UX: dashboard cards, wellness score, quick actions, mood log
  4   |  * Phase 2 Functional: dashboard data with auth
  5   |  */
  6   | 
  7   | import { test, expect } from '@playwright/test';
  8   | import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';
  9   | 
  10  | let user = testUser();
  11  | let token = '';
  12  | let userData = {};
  13  | 
  14  | test.beforeAll(async () => {
  15  |   token = await registerViaAPI(user.displayName, user.password);
  16  |   userData = { id: 'test', displayName: user.displayName, avatar: '🦋', role: 'patient' };
  17  | });
  18  | 
  19  | test.afterAll(async () => {
  20  |   await deleteViaAPI(token);
  21  | });
  22  | 
  23  | test.describe('Patient Dashboard', () => {
  24  |   test.beforeEach(async ({ page }) => {
  25  |     await setAuthToken(page, token, userData);
  26  |     await page.goto('/dashboard');
  27  |     await page.waitForLoadState('networkidle').catch(() => {});
  28  |   });
  29  | 
  30  |   test('dashboard loads without redirect', async ({ page }) => {
  31  |     expect(page.url()).toContain('/dashboard');
  32  |     await expect(page.locator('main')).toBeVisible();
  33  |   });
  34  | 
  35  |   test('user greeting visible', async ({ page }) => {
  36  |     // Should show greeting (Good morning/afternoon/evening)
  37  |     const greeting = page.getByText(/good morning|good afternoon|good evening/i);
  38  |     await expect(greeting).toBeVisible({ timeout: 8000 });
  39  |   });
  40  | 
  41  |   test('stat cards visible (wellness, chats, journals, mood)', async ({ page }) => {
  42  |     // 4 stat cards
  43  |     const cards = page.locator('[class*="card"]');
  44  |     const count = await cards.count();
  45  |     expect(count).toBeGreaterThan(0);
  46  |   });
  47  | 
  48  |   test('wellness score bar visible', async ({ page }) => {
  49  |     const wellnessBar = page.locator('[class*="progress"], [class*="wellness"], [class*="gradient-brand"]').first();
  50  |     await expect(wellnessBar).toBeVisible({ timeout: 8000 });
  51  |   });
  52  | 
  53  |   test('mood log card visible', async ({ page }) => {
  54  |     const moodCard = page.getByText(/mood|how.*feeling|log.*mood/i).first();
  55  |     await expect(moodCard).toBeVisible({ timeout: 8000 });
  56  |   });
  57  | 
  58  |   test('quick actions visible', async ({ page }) => {
  59  |     // Quick action buttons (Chat, Journal, Assessment, etc.)
  60  |     const quickActions = page.getByRole('link', { name: /chat|journal|assessment|book/i });
  61  |     const count = await quickActions.count();
  62  |     expect(count).toBeGreaterThan(0);
  63  |   });
  64  | 
  65  |   test('daily reminder card visible', async ({ page }) => {
  66  |     const reminder = page.getByText(/daily reminder|your feelings|take.*care/i);
> 67  |     await expect(reminder).toBeVisible({ timeout: 8000 });
      |                            ^ Error: expect(locator).toBeVisible() failed
  68  |   });
  69  | 
  70  |   test('no horizontal scroll on mobile dashboard', async ({ page }) => {
  71  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  72  |     const viewportWidth = page.viewportSize()?.width || 375;
  73  |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  74  |   });
  75  | 
  76  |   test('loading skeleton shown then replaced with data', async ({ page }) => {
  77  |     // Navigate fresh to catch loading state
  78  |     await page.goto('/dashboard');
  79  |     // Skeleton should appear briefly then disappear
  80  |     await page.waitForLoadState('networkidle').catch(() => {});
  81  |     // After load, real content should be visible
  82  |     await expect(page.locator('main')).toBeVisible();
  83  |   });
  84  | });
  85  | 
  86  | test.describe('Dashboard Navigation', () => {
  87  |   test.beforeEach(async ({ page }) => {
  88  |     await setAuthToken(page, token, userData);
  89  |   });
  90  | 
  91  |   test('navbar shows logged-in state', async ({ page }) => {
  92  |     await page.goto('/dashboard');
  93  |     // Should show dashboard link, notifications, settings
  94  |     const navbar = page.locator('header').first();
  95  |     await expect(navbar).toBeVisible();
  96  |     // Should NOT show "Get Started" button (that's for logged-out)
  97  |     const getStarted = page.getByRole('link', { name: /get started/i });
  98  |     await expect(getStarted).not.toBeVisible({ timeout: 3000 }).catch(() => {});
  99  |   });
  100 | 
  101 |   test('notification bell visible', async ({ page }) => {
  102 |     await page.goto('/dashboard');
  103 |     const bell = page.locator('a[href="/notifications"], button[aria-label*="notification" i]');
  104 |     await expect(bell.first()).toBeVisible({ timeout: 5000 });
  105 |   });
  106 | 
  107 |   test('settings link works', async ({ page }) => {
  108 |     await page.goto('/dashboard');
  109 |     const settingsLink = page.locator('a[href="/settings"]').first();
  110 |     if (await settingsLink.isVisible()) {
  111 |       await settingsLink.click();
  112 |       await expect(page).toHaveURL(/settings/);
  113 |     }
  114 |   });
  115 | });
  116 | 
```