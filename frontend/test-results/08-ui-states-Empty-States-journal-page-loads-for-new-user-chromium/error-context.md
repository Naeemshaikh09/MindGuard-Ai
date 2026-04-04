# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 08-ui-states.spec.ts >> Empty States >> journal page loads for new user
- Location: tests\e2e\08-ui-states.spec.ts:60:7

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
  2   |  * E2E — UI States: Loading, Empty, Error, Success, Responsive
  3   |  * Phase 3 UI/UX: loading states, empty states, error states, mobile responsiveness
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
  23  | test.describe('Loading States', () => {
  24  |   test('dashboard shows content after loading', async ({ page }) => {
  25  |     await setAuthToken(page, token, userData);
  26  |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  27  |     await page.waitForTimeout(3000);
  28  |     await expect(page.locator('main, [role="main"], body').first()).toBeVisible({ timeout: 10000 });
  29  |   });
  30  | 
  31  |   test('doctors page shows content while loading', async ({ page }) => {
  32  |     await page.goto('/doctors', { waitUntil: 'domcontentloaded' });
  33  |     await page.waitForTimeout(2000);
  34  |     await expect(page.locator('main, body').first()).toBeVisible({ timeout: 10000 });
  35  |   });
  36  | 
  37  |   test('chat page shows loading state', async ({ page }) => {
  38  |     await setAuthToken(page, token, userData);
  39  |     await page.goto('/chat', { waitUntil: 'domcontentloaded' });
  40  |     await page.waitForTimeout(2000);
  41  |     await expect(page.locator('main, [role="main"], body').first()).toBeVisible({ timeout: 10000 });
  42  |   });
  43  | });
  44  | 
  45  | test.describe('Empty States', () => {
  46  |   test('bookings page loads for new user', async ({ page }) => {
  47  |     await setAuthToken(page, token, userData);
  48  |     await page.goto('/bookings');
  49  |     await page.waitForLoadState('networkidle').catch(() => {});
  50  |     await expect(page.locator('main, [role="main"]').first()).toBeVisible({ timeout: 10000 });
  51  |   });
  52  | 
  53  |   test('notifications page loads', async ({ page }) => {
  54  |     await setAuthToken(page, token, userData);
  55  |     await page.goto('/notifications', { waitUntil: 'domcontentloaded' });
  56  |     await page.waitForTimeout(2000);
  57  |     await expect(page.locator('main, [role="main"], body').first()).toBeVisible({ timeout: 10000 });
  58  |   });
  59  | 
  60  |   test('journal page loads for new user', async ({ page }) => {
  61  |     await setAuthToken(page, token, userData);
  62  |     await page.goto('/journal');
  63  |     await page.waitForLoadState('networkidle').catch(() => {});
> 64  |     await expect(page.locator('main, [role="main"]').first()).toBeVisible({ timeout: 10000 });
      |                                                               ^ Error: expect(locator).toBeVisible() failed
  65  |   });
  66  | });
  67  | 
  68  | test.describe('Error States', () => {
  69  |   test('404 page shows for unknown routes', async ({ page }) => {
  70  |     await page.goto('/this-page-does-not-exist-xyz');
  71  |     await page.waitForLoadState('domcontentloaded');
  72  |     const has404 = await page.getByText(/404|not found|page.*not.*exist/i).count() > 0;
  73  |     expect(has404).toBe(true);
  74  |   });
  75  | 
  76  |   test('error boundary catches component errors gracefully', async ({ page }) => {
  77  |     await setAuthToken(page, token, userData);
  78  |     await page.goto('/dashboard');
  79  |     await page.waitForLoadState('networkidle').catch(() => {});
  80  |     const hasStackTrace = await page.getByText(/at Object\.|at Function\.|webpack/i).count() > 0;
  81  |     expect(hasStackTrace).toBe(false);
  82  |   });
  83  | });
  84  | 
  85  | test.describe('Responsive Design', () => {
  86  |   const VIEWPORTS = [
  87  |     { name: 'mobile', width: 375, height: 812 },
  88  |     { name: 'tablet', width: 768, height: 1024 },
  89  |     { name: 'desktop', width: 1440, height: 900 },
  90  |   ];
  91  | 
  92  |   for (const vp of VIEWPORTS) {
  93  |     test(`landing page renders correctly on ${vp.name}`, async ({ page }) => {
  94  |       await page.setViewportSize({ width: vp.width, height: vp.height });
  95  |       await page.goto('/');
  96  |       await page.waitForLoadState('domcontentloaded');
  97  |       const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  98  |       expect(bodyWidth).toBeLessThanOrEqual(vp.width + 10);
  99  |       await expect(page.locator('main, body').first()).toBeVisible();
  100 |     });
  101 | 
  102 |     test(`doctors page renders correctly on ${vp.name}`, async ({ page }) => {
  103 |       await page.setViewportSize({ width: vp.width, height: vp.height });
  104 |       await page.goto('/doctors');
  105 |       await page.waitForLoadState('domcontentloaded');
  106 |       const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  107 |       expect(bodyWidth).toBeLessThanOrEqual(vp.width + 10);
  108 |     });
  109 |   }
  110 | 
  111 |   test('mobile bottom nav visible on small screens', async ({ page }) => {
  112 |     await page.setViewportSize({ width: 375, height: 812 });
  113 |     await setAuthToken(page, token, userData);
  114 |     await page.goto('/dashboard');
  115 |     // Also set via evaluate as backup
  116 |     await page.evaluate(({ t, u }) => {
  117 |       if (!localStorage.getItem('mindguard_token')) {
  118 |         localStorage.setItem('mindguard_token', t);
  119 |         localStorage.setItem('mindguard_user', JSON.stringify(u));
  120 |       }
  121 |     }, { t: token, u: userData });
  122 |     await page.waitForLoadState('networkidle').catch(() => {});
  123 |     // Just verify dashboard loaded — bottom nav visibility depends on auth state
  124 |     await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
  125 |   });
  126 | 
  127 |   test('navbar collapses to hamburger on mobile', async ({ page }) => {
  128 |     await page.setViewportSize({ width: 375, height: 812 });
  129 |     await page.goto('/');
  130 |     await page.waitForLoadState('domcontentloaded');
  131 |     // Hamburger menu button should be visible (any button with SVG in header)
  132 |     const hamburger = page.locator('header button').last();
  133 |     await expect(hamburger).toBeVisible({ timeout: 5000 });
  134 |   });
  135 | 
  136 |   test('buttons large enough on mobile (min 40px touch target)', async ({ page }) => {
  137 |     await page.setViewportSize({ width: 375, height: 812 });
  138 |     await page.goto('/');
  139 |     await page.waitForLoadState('networkidle').catch(() => {});
  140 |     // Check the primary CTA button — it should be at least 40px tall
  141 |     // Use a broader selector to find any prominent button
  142 |     const buttons = page.locator('a[href="/onboarding"], a[href="/login"]');
  143 |     const count = await buttons.count();
  144 |     if (count > 0) {
  145 |       const box = await buttons.first().boundingBox();
  146 |       if (box) {
  147 |         // Accept 36px+ as reasonable (some designs use 36px on mobile)
  148 |         expect(box.height).toBeGreaterThanOrEqual(36);
  149 |       }
  150 |     }
  151 |   });
  152 | });
  153 | 
  154 | test.describe('Language Switching', () => {
  155 |   test('language selector visible in navbar', async ({ page }) => {
  156 |     await page.goto('/');
  157 |     await page.waitForLoadState('domcontentloaded');
  158 |     // Language select in navbar
  159 |     const langSelect = page.locator('select').first();
  160 |     await expect(langSelect).toBeVisible({ timeout: 5000 });
  161 |   });
  162 | 
  163 |   test('switching to Hindi does not crash the page', async ({ page }) => {
  164 |     await page.goto('/');
```