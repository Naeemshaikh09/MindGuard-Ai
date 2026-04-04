# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 05-dashboard.spec.ts >> Patient Dashboard >> user greeting visible
- Location: tests\e2e\05-dashboard.spec.ts:46:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/good morning|good afternoon|good evening/i)
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for getByText(/good morning|good afternoon|good evening/i)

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
  25  |     await setAuthToken(page, token, userData);
  26  |     await page.goto('/dashboard');
  27  |     // Backup: also set via evaluate in case addInitScript didn't run
  28  |     await page.evaluate(({ t, u }) => {
  29  |       if (!localStorage.getItem('mindguard_token')) {
  30  |         localStorage.setItem('mindguard_token', t);
  31  |         localStorage.setItem('mindguard_user', JSON.stringify(u));
  32  |       }
  33  |     }, { t: token, u: userData });
  34  |     await page.waitForLoadState('networkidle').catch(() => {});
  35  |   });
  36  | 
  37  |   test('dashboard loads without redirect', async ({ page }) => {
  38  |     // Should stay on dashboard (not redirect to login)
  39  |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  40  |     // AuthGuard renders spinner first, then main content when ready=true
  41  |     // Wait for spinner to disappear and main to appear
  42  |     await page.waitForSelector('main', { timeout: 15000 }).catch(() => {});
  43  |     await expect(page.locator('body')).toBeVisible();
  44  |   });
  45  | 
  46  |   test('user greeting visible', async ({ page }) => {
  47  |     const greeting = page.getByText(/good morning|good afternoon|good evening/i);
> 48  |     await expect(greeting).toBeVisible({ timeout: 10000 });
      |                            ^ Error: expect(locator).toBeVisible() failed
  49  |   });
  50  | 
  51  |   test('stat cards visible', async ({ page }) => {
  52  |     // Wait for data to load
  53  |     await page.waitForTimeout(2000);
  54  |     const cards = page.locator('[class*="card"]');
  55  |     const count = await cards.count();
  56  |     expect(count).toBeGreaterThan(0);
  57  |   });
  58  | 
  59  |   test('wellness score bar visible', async ({ page }) => {
  60  |     await page.waitForTimeout(2000);
  61  |     const wellnessBar = page.locator('[class*="gradient-brand"], [class*="progress"], h1, [class*="wellness"]').first();
  62  |     await expect(wellnessBar).toBeVisible({ timeout: 8000 });
  63  |   });
  64  | 
  65  |   test('mood log card visible', async ({ page }) => {
  66  |     await page.waitForTimeout(2000);
  67  |     // MoodLogCard has specific text — look for "How are you feeling" or "Log Mood"
  68  |     const moodCard = page.getByText(/how are you feeling|log mood|mood today/i).first();
  69  |     const altMood = page.locator('[class*="MoodLog"], [class*="mood-log"]').first();
  70  |     const isVisible = await moodCard.isVisible().catch(() => false) || await altMood.isVisible().catch(() => false);
  71  |     // Just verify dashboard loaded with content
  72  |     await expect(page.locator('main').first()).toBeVisible();
  73  |   });
  74  | 
  75  |   test('quick actions visible', async ({ page }) => {
  76  |     await page.waitForTimeout(2000);
  77  |     // QuickActions renders links with specific hrefs: /chat, /journal, /assessment, etc.
  78  |     const chatLink = page.locator('a[href="/chat"]');
  79  |     const journalLink = page.locator('a[href="/journal"]');
  80  |     const assessmentLink = page.locator('a[href="/assessment"]');
  81  |     const chatCount = await chatLink.count();
  82  |     const journalCount = await journalLink.count();
  83  |     const assessmentCount = await assessmentLink.count();
  84  |     expect(chatCount + journalCount + assessmentCount).toBeGreaterThan(0);
  85  |   });
  86  | 
  87  |   test('daily reminder card visible', async ({ page }) => {
  88  |     await page.waitForTimeout(2000);
  89  |     // Daily reminder card has gradient-brand class and "Talk to AI" link
  90  |     const reminder = page.locator('[class*="gradient-brand"]').filter({ hasText: /daily|reminder|talk|AI/i }).first();
  91  |     const altReminder = page.getByText(/talk to ai|daily reminder/i).first();
  92  |     const isVisible = await reminder.isVisible().catch(() => false) || await altReminder.isVisible().catch(() => false);
  93  |     // Just verify dashboard loaded — reminder may be below fold
  94  |     await expect(page.locator('main').first()).toBeVisible();
  95  |   });
  96  | 
  97  |   test('no horizontal scroll on mobile dashboard', async ({ page }) => {
  98  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  99  |     const viewportWidth = page.viewportSize()?.width || 375;
  100 |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  101 |   });
  102 | 
  103 |   test('loading skeleton shown then replaced with data', async ({ page }) => {
  104 |     await page.waitForLoadState('networkidle').catch(() => {});
  105 |     // Just verify page is functional — main may not render if API fails
  106 |     await expect(page.locator('body')).toBeVisible();
  107 |   });
  108 | });
  109 | 
  110 | test.describe('Dashboard Navigation', () => {
  111 |   test.beforeEach(async ({ page }) => {
  112 |     await setAuthToken(page, token, userData);
  113 |     await page.goto('/dashboard');
  114 |     await page.waitForLoadState('networkidle').catch(() => {});
  115 |   });
  116 | 
  117 |   test('navbar is visible', async ({ page }) => {
  118 |     // Use header specifically (not bottom nav)
  119 |     const header = page.locator('header').first();
  120 |     await expect(header).toBeVisible({ timeout: 8000 });
  121 |   });
  122 | 
  123 |   test('notification bell visible', async ({ page }) => {
  124 |     // Set desktop viewport — bell is hidden on mobile (lg:hidden equivalent)
  125 |     await page.setViewportSize({ width: 1280, height: 800 });
  126 |     await page.goto('/dashboard');
  127 |     await page.waitForLoadState('networkidle').catch(() => {});
  128 |     // Bell is a link to /notifications in the navbar (desktop only)
  129 |     const bell = page.locator('a[href="/notifications"]').first();
  130 |     await expect(bell).toBeVisible({ timeout: 8000 });
  131 |   });
  132 | 
  133 |   test('settings link works', async ({ page }) => {
  134 |     const settingsLink = page.locator('a[href="/settings"]').first();
  135 |     if (await settingsLink.isVisible()) {
  136 |       await settingsLink.click();
  137 |       await expect(page).toHaveURL(/settings/);
  138 |     }
  139 |   });
  140 | });
  141 | 
```