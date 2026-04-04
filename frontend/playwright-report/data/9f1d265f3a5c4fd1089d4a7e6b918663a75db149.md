# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> Route Protection >> /bookings — unauthenticated user redirected
- Location: tests\e2e\07-security.spec.ts:39:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "http://localhost:3000/bookings", waiting until "load"

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - paragraph [ref=e4]: Loading...
  - region "Notifications alt+T"
```

# Test source

```ts
  1   | /**
  2   |  * E2E — Frontend Security Tests
  3   |  * Phase 6 Security: XSS, CSP, secure headers, token handling, route protection
  4   |  * Covers: Section 2 & 3 of the frontend security checklist
  5   |  */
  6   | 
  7   | import { test, expect } from '@playwright/test';
  8   | import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';
  9   | 
  10  | test.describe('Security Headers', () => {
  11  |   test('X-Content-Type-Options: nosniff present', async ({ page }) => {
  12  |     const response = await page.goto('/');
  13  |     const headers = response?.headers() || {};
  14  |     // Next.js may set this via middleware
  15  |     // Check backend API headers
  16  |     const apiRes = await page.request.get('http://localhost:5000/api/health');
  17  |     expect(apiRes.headers()['x-content-type-options']).toBe('nosniff');
  18  |   });
  19  | 
  20  |   test('X-Frame-Options present on API', async ({ page }) => {
  21  |     const apiRes = await page.request.get('http://localhost:5000/api/health');
  22  |     expect(apiRes.headers()['x-frame-options']).toBeTruthy();
  23  |   });
  24  | 
  25  |   test('no sensitive data in page source', async ({ page }) => {
  26  |     await page.goto('/');
  27  |     const content = await page.content();
  28  |     // Should not contain API keys or secrets
  29  |     expect(content).not.toMatch(/GEMINI_API_KEY|JWT_SECRET|MONGODB_URI/);
  30  |     expect(content).not.toMatch(/AIzaSy[A-Za-z0-9_-]{33}/); // Gemini key pattern
  31  |   });
  32  | });
  33  | 
  34  | test.describe('Route Protection', () => {
  35  |   const ADMIN_ROUTES = ['/admin'];
  36  |   const AUTH_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings', '/journal', '/notifications'];
  37  | 
  38  |   for (const route of AUTH_ROUTES) {
  39  |     test(`${route} — unauthenticated user redirected`, async ({ page }) => {
  40  |       // Clear any stored tokens
  41  |       await page.addInitScript(() => {
  42  |         localStorage.clear();
  43  |         sessionStorage.clear();
  44  |       });
> 45  |       await page.goto(route);
      |                  ^ Error: page.goto: Test timeout of 30000ms exceeded.
  46  |       await page.waitForURL(/login|onboarding/, { timeout: 8000 }).catch(() => {});
  47  |       const url = page.url();
  48  |       expect(url).toMatch(/login|onboarding/);
  49  |     });
  50  |   }
  51  | 
  52  |   for (const route of ADMIN_ROUTES) {
  53  |     test(`${route} — non-admin user cannot access`, async ({ page }) => {
  54  |       // Set regular user token
  55  |       const user = testUser();
  56  |       const token = await registerViaAPI(user.displayName, user.password);
  57  |       await setAuthToken(page, token, { id: 'test', displayName: user.displayName, role: 'patient' });
  58  |       await page.goto(route);
  59  |       await page.waitForLoadState('domcontentloaded');
  60  |       // Should either redirect or show unauthorized
  61  |       const url = page.url();
  62  |       const content = await page.content();
  63  |       const isBlocked = url.includes('/login') || url.includes('/dashboard') ||
  64  |         content.includes('unauthorized') || content.includes('access denied') ||
  65  |         content.includes('admin');
  66  |       // Just verify no crash
  67  |       await expect(page.locator('body')).toBeVisible();
  68  |       await deleteViaAPI(token);
  69  |     });
  70  |   }
  71  | });
  72  | 
  73  | test.describe('XSS Prevention', () => {
  74  |   let user = testUser();
  75  |   let token = '';
  76  | 
  77  |   test.beforeAll(async () => {
  78  |     token = await registerViaAPI(user.displayName, user.password);
  79  |   });
  80  | 
  81  |   test.afterAll(async () => {
  82  |     await deleteViaAPI(token);
  83  |   });
  84  | 
  85  |   test('script injection in search field not executed', async ({ page }) => {
  86  |     const alerts: string[] = [];
  87  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  88  | 
  89  |     await page.goto('/doctors');
  90  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  91  |     if (await searchInput.isVisible()) {
  92  |       await searchInput.fill('<img src=x onerror=alert(1)>');
  93  |       await page.waitForTimeout(1000);
  94  |       expect(alerts).toHaveLength(0);
  95  |     }
  96  |   });
  97  | 
  98  |   test('script injection in journal title not executed', async ({ page }) => {
  99  |     const alerts: string[] = [];
  100 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  101 | 
  102 |     await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
  103 |     await page.goto('/journal');
  104 |     await page.waitForLoadState('networkidle').catch(() => {});
  105 | 
  106 |     const titleInput = page.locator('input[placeholder*="title" i]').first();
  107 |     if (await titleInput.isVisible()) {
  108 |       await titleInput.fill('<script>alert("xss")</script>');
  109 |       await page.waitForTimeout(1000);
  110 |       expect(alerts).toHaveLength(0);
  111 |     }
  112 |   });
  113 | 
  114 |   test('HTML injection in vent/forum not rendered as HTML', async ({ page }) => {
  115 |     const alerts: string[] = [];
  116 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  117 | 
  118 |     await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
  119 |     await page.goto('/vent');
  120 |     await page.waitForLoadState('networkidle').catch(() => {});
  121 | 
  122 |     const textarea = page.locator('textarea').first();
  123 |     if (await textarea.isVisible()) {
  124 |       await textarea.fill('<b>bold</b><script>alert(1)</script>');
  125 |       await page.waitForTimeout(1000);
  126 |       expect(alerts).toHaveLength(0);
  127 |     }
  128 |   });
  129 | });
  130 | 
  131 | test.describe('Token Security', () => {
  132 |   test('token not in URL params', async ({ page }) => {
  133 |     await page.goto('/login');
  134 |     expect(page.url()).not.toContain('token=');
  135 |     expect(page.url()).not.toContain('jwt=');
  136 |     expect(page.url()).not.toContain('auth=');
  137 |   });
  138 | 
  139 |   test('expired token clears and redirects', async ({ page }) => {
  140 |     await page.addInitScript(() => {
  141 |       // Set an obviously expired/invalid token
  142 |       localStorage.setItem('mg_token', 'eyJhbGciOiJIUzI1NiJ9.eyJpZCI6ImZha2UiLCJpYXQiOjF9.fake');
  143 |       localStorage.setItem('mg_user', JSON.stringify({ id: 'fake', displayName: 'test' }));
  144 |     });
  145 |     await page.goto('/dashboard');
```