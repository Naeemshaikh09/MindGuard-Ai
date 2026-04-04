# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> Security Headers >> X-Frame-Options present on API
- Location: tests\e2e\07-security.spec.ts:15:7

# Error details

```
Error: apiRequestContext.get: connect ECONNREFUSED 127.0.0.1:5000
Call log:
  - → GET http://127.0.0.1:5000/api/health
    - user-agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.7727.15 Safari/537.36
    - accept: */*
    - accept-encoding: gzip,deflate,br

```

# Test source

```ts
  1   | /**
  2   |  * E2E — Frontend Security Tests
  3   |  * Phase 6 Security: XSS, CSP, secure headers, token handling, route protection
  4   |  */
  5   | 
  6   | import { test, expect } from '@playwright/test';
  7   | import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';
  8   | 
  9   | test.describe('Security Headers', () => {
  10  |   test('X-Content-Type-Options: nosniff present on API', async ({ page }) => {
  11  |     const apiRes = await page.request.get('http://127.0.0.1:5000/api/health');
  12  |     expect(apiRes.headers()['x-content-type-options']).toBe('nosniff');
  13  |   });
  14  | 
  15  |   test('X-Frame-Options present on API', async ({ page }) => {
> 16  |     const apiRes = await page.request.get('http://127.0.0.1:5000/api/health');
      |                                       ^ Error: apiRequestContext.get: connect ECONNREFUSED 127.0.0.1:5000
  17  |     expect(apiRes.headers()['x-frame-options']).toBeTruthy();
  18  |   });
  19  | 
  20  |   test('no sensitive data in page source', async ({ page }) => {
  21  |     await page.goto('/');
  22  |     await page.waitForLoadState('domcontentloaded');
  23  |     const content = await page.content();
  24  |     expect(content).not.toMatch(/JWT_SECRET|MONGODB_URI/);
  25  |     expect(content).not.toMatch(/AIzaSy[A-Za-z0-9_-]{33}/);
  26  |   });
  27  | });
  28  | 
  29  | test.describe('Route Protection', () => {
  30  |   const AUTH_ROUTES = ['/dashboard', '/chat', '/bookings', '/progress', '/journal'];
  31  | 
  32  |   for (const route of AUTH_ROUTES) {
  33  |     test(`${route} — unauthenticated user redirected`, async ({ page }) => {
  34  |       await page.addInitScript(() => {
  35  |         try { localStorage.clear(); } catch(e) {}
  36  |         try { sessionStorage.clear(); } catch(e) {}
  37  |       });
  38  |       await page.goto(route, { timeout: 20000, waitUntil: 'domcontentloaded' });
  39  |       // window.location.replace fires after React hydration
  40  |       await page.waitForURL(/login|onboarding/, { timeout: 12000 }).catch(() => {});
  41  |       for (let i = 0; i < 25; i++) {
  42  |         if (page.url().match(/login|onboarding/)) break;
  43  |         await page.waitForTimeout(400);
  44  |       }
  45  |       await expect(page).toHaveURL(/login|onboarding/);
  46  |     });
  47  |   }
  48  | 
  49  |   test('/admin — non-admin user cannot access', async ({ page }) => {
  50  |     const user = testUser();
  51  |     const result = await registerViaAPI(user.displayName, user.password);
  52  |     const token = result.token;
  53  |     await setAuthToken(page, token, result.user);
  54  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  55  |     await page.waitForLoadState('domcontentloaded');
  56  |     await expect(page.locator('body')).toBeVisible();
  57  |     await deleteViaAPI(token);
  58  |   });
  59  | });
  60  | 
  61  | test.describe('XSS Prevention', () => {
  62  |   let user = testUser();
  63  |   let token = '';
  64  | 
  65  |   test.beforeAll(async () => {
  66  |     const result = await registerViaAPI(user.displayName, user.password);
  67  |     token = result.token;
  68  |   });
  69  | 
  70  |   test.afterAll(async () => {
  71  |     await deleteViaAPI(token);
  72  |   });
  73  | 
  74  |   test('script injection in search field not executed', async ({ page }) => {
  75  |     const alerts: string[] = [];
  76  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  77  |     await page.goto('/doctors');
  78  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  79  |     if (await searchInput.isVisible()) {
  80  |       await searchInput.fill('<img src=x onerror=alert(1)>');
  81  |       await page.waitForTimeout(1000);
  82  |       expect(alerts).toHaveLength(0);
  83  |     }
  84  |   });
  85  | 
  86  |   test('script injection in journal title not executed', async ({ page }) => {
  87  |     const alerts: string[] = [];
  88  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  89  |     await setAuthToken(page, token, {});
  90  |     await page.goto('/journal');
  91  |     await page.waitForLoadState('networkidle').catch(() => {});
  92  |     const titleInput = page.locator('input[placeholder*="title" i]').first();
  93  |     if (await titleInput.isVisible()) {
  94  |       await titleInput.fill('<script>alert("xss")</script>');
  95  |       await page.waitForTimeout(1000);
  96  |       expect(alerts).toHaveLength(0);
  97  |     }
  98  |   });
  99  | 
  100 |   test('HTML injection in vent/forum not rendered as HTML', async ({ page }) => {
  101 |     const alerts: string[] = [];
  102 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  103 |     await setAuthToken(page, token, {});
  104 |     await page.goto('/vent');
  105 |     await page.waitForLoadState('networkidle').catch(() => {});
  106 |     const textarea = page.locator('textarea').first();
  107 |     if (await textarea.isVisible()) {
  108 |       await textarea.fill('<b>bold</b><script>alert(1)</script>');
  109 |       await page.waitForTimeout(1000);
  110 |       expect(alerts).toHaveLength(0);
  111 |     }
  112 |   });
  113 | });
  114 | 
  115 | test.describe('Token Security', () => {
  116 |   test('token not in URL params', async ({ page }) => {
```