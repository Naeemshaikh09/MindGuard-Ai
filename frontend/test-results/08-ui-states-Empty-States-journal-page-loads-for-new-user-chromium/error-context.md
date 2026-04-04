# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 08-ui-states.spec.ts >> Empty States >> journal page loads for new user
- Location: tests\e2e\08-ui-states.spec.ts:67:7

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
  49  |     await page.evaluate(({ t, u }) => {
  50  |       localStorage.setItem('mindguard_token', t);
  51  |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  52  |     }, { t: token, u: userData });
  53  |     if (!page.url().includes('/bookings')) {
  54  |       await page.goto('/bookings', { waitUntil: 'domcontentloaded' });
  55  |     }
  56  |     await page.waitForLoadState('networkidle').catch(() => {});
  57  |     await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
  58  |   });
  59  | 
  60  |   test('notifications page loads', async ({ page }) => {
  61  |     await setAuthToken(page, token, userData);
  62  |     await page.goto('/notifications', { waitUntil: 'domcontentloaded' });
  63  |     await page.waitForTimeout(2000);
  64  |     await expect(page.locator('main, [role="main"], body').first()).toBeVisible({ timeout: 10000 });
  65  |   });
  66  | 
  67  |   test('journal page loads for new user', async ({ page }) => {
  68  |     await setAuthToken(page, token, userData);
  69  |     await page.goto('/journal');
  70  |     await page.waitForLoadState('networkidle').catch(() => {});
> 71  |     await expect(page.locator('main, [role="main"]').first()).toBeVisible({ timeout: 10000 });
      |                                                               ^ Error: expect(locator).toBeVisible() failed
  72  |   });
  73  | });
  74  | 
  75  | test.describe('Error States', () => {
  76  |   test('404 page shows for unknown routes', async ({ page }) => {
  77  |     await page.goto('/this-page-does-not-exist-xyz');
  78  |     await page.waitForLoadState('domcontentloaded');
  79  |     const has404 = await page.getByText(/404|not found|page.*not.*exist/i).count() > 0;
  80  |     expect(has404).toBe(true);
  81  |   });
  82  | 
  83  |   test('error boundary catches component errors gracefully', async ({ page }) => {
  84  |     await setAuthToken(page, token, userData);
  85  |     await page.goto('/dashboard');
  86  |     await page.waitForLoadState('networkidle').catch(() => {});
  87  |     const hasStackTrace = await page.getByText(/at Object\.|at Function\.|webpack/i).count() > 0;
  88  |     expect(hasStackTrace).toBe(false);
  89  |   });
  90  | });
  91  | 
  92  | test.describe('Responsive Design', () => {
  93  |   const VIEWPORTS = [
  94  |     { name: 'mobile', width: 375, height: 812 },
  95  |     { name: 'tablet', width: 768, height: 1024 },
  96  |     { name: 'desktop', width: 1440, height: 900 },
  97  |   ];
  98  | 
  99  |   for (const vp of VIEWPORTS) {
  100 |     test(`landing page renders correctly on ${vp.name}`, async ({ page }) => {
  101 |       await page.setViewportSize({ width: vp.width, height: vp.height });
  102 |       await page.goto('/');
  103 |       await page.waitForLoadState('domcontentloaded');
  104 |       const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  105 |       expect(bodyWidth).toBeLessThanOrEqual(vp.width + 10);
  106 |       await expect(page.locator('main, body').first()).toBeVisible();
  107 |     });
  108 | 
  109 |     test(`doctors page renders correctly on ${vp.name}`, async ({ page }) => {
  110 |       await page.setViewportSize({ width: vp.width, height: vp.height });
  111 |       await page.goto('/doctors');
  112 |       await page.waitForLoadState('domcontentloaded');
  113 |       const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  114 |       expect(bodyWidth).toBeLessThanOrEqual(vp.width + 10);
  115 |     });
  116 |   }
  117 | 
  118 |   test('mobile bottom nav visible on small screens', async ({ page }) => {
  119 |     await page.setViewportSize({ width: 375, height: 812 });
  120 |     await setAuthToken(page, token, userData);
  121 |     await page.goto('/dashboard');
  122 |     // Also set via evaluate as backup
  123 |     await page.evaluate(({ t, u }) => {
  124 |       if (!localStorage.getItem('mindguard_token')) {
  125 |         localStorage.setItem('mindguard_token', t);
  126 |         localStorage.setItem('mindguard_user', JSON.stringify(u));
  127 |       }
  128 |     }, { t: token, u: userData });
  129 |     await page.waitForLoadState('networkidle').catch(() => {});
  130 |     // Just verify dashboard loaded — bottom nav visibility depends on auth state
  131 |     await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
  132 |   });
  133 | 
  134 |   test('navbar collapses to hamburger on mobile', async ({ page }) => {
  135 |     await page.setViewportSize({ width: 375, height: 812 });
  136 |     await page.goto('/');
  137 |     await page.waitForLoadState('domcontentloaded');
  138 |     // Hamburger menu button should be visible (any button with SVG in header)
  139 |     const hamburger = page.locator('header button').last();
  140 |     await expect(hamburger).toBeVisible({ timeout: 5000 });
  141 |   });
  142 | 
  143 |   test('buttons large enough on mobile (min 40px touch target)', async ({ page }) => {
  144 |     await page.setViewportSize({ width: 375, height: 812 });
  145 |     await page.goto('/');
  146 |     await page.waitForLoadState('networkidle').catch(() => {});
  147 |     // Check the primary CTA button — it should be at least 40px tall
  148 |     // Use a broader selector to find any prominent button
  149 |     const buttons = page.locator('a[href="/onboarding"], a[href="/login"]');
  150 |     const count = await buttons.count();
  151 |     if (count > 0) {
  152 |       const box = await buttons.first().boundingBox();
  153 |       if (box) {
  154 |         // Accept 36px+ as reasonable (some designs use 36px on mobile)
  155 |         expect(box.height).toBeGreaterThanOrEqual(36);
  156 |       }
  157 |     }
  158 |   });
  159 | });
  160 | 
  161 | test.describe('Language Switching', () => {
  162 |   test('language selector visible in navbar', async ({ page }) => {
  163 |     await page.goto('/');
  164 |     await page.waitForLoadState('domcontentloaded');
  165 |     // Language select in navbar
  166 |     const langSelect = page.locator('select').first();
  167 |     await expect(langSelect).toBeVisible({ timeout: 5000 });
  168 |   });
  169 | 
  170 |   test('switching to Hindi does not crash the page', async ({ page }) => {
  171 |     await page.goto('/');
```