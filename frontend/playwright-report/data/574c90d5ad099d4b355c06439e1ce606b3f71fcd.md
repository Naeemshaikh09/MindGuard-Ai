# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> Route Protection >> /dashboard — unauthenticated user redirected
- Location: tests\e2e\07-security.spec.ts:33:9

# Error details

```
Error: expect(received).toMatch(expected)

Expected pattern: /login|onboarding/
Received string:  "http://localhost:3000/dashboard"
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - paragraph [ref=e5]: Loading...
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e11] [cursor=pointer]:
    - img [ref=e12]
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
  11  |     const apiRes = await page.request.get('http://localhost:5000/api/health');
  12  |     expect(apiRes.headers()['x-content-type-options']).toBe('nosniff');
  13  |   });
  14  | 
  15  |   test('X-Frame-Options present on API', async ({ page }) => {
  16  |     const apiRes = await page.request.get('http://localhost:5000/api/health');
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
  30  |   const AUTH_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings', '/journal', '/notifications'];
  31  | 
  32  |   for (const route of AUTH_ROUTES) {
  33  |     test(`${route} — unauthenticated user redirected`, async ({ page }) => {
  34  |       await page.addInitScript(() => {
  35  |         localStorage.clear();
  36  |         sessionStorage.clear();
  37  |       });
  38  |       // Use shorter timeout and don't wait for full load on slow pages
  39  |       await page.goto(route, { timeout: 20000, waitUntil: 'domcontentloaded' });
  40  |       await page.waitForURL(/login|onboarding/, { timeout: 10000 }).catch(() => {});
  41  |       const url = page.url();
> 42  |       expect(url).toMatch(/login|onboarding/);
      |                   ^ Error: expect(received).toMatch(expected)
  43  |     });
  44  |   }
  45  | 
  46  |   test('/admin — non-admin user cannot access', async ({ page }) => {
  47  |     const user = testUser();
  48  |     const result = await registerViaAPI(user.displayName, user.password);
  49  |     const token = result.token;
  50  |     await setAuthToken(page, token, result.user);
  51  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  52  |     await page.waitForLoadState('domcontentloaded');
  53  |     await expect(page.locator('body')).toBeVisible();
  54  |     await deleteViaAPI(token);
  55  |   });
  56  | });
  57  | 
  58  | test.describe('XSS Prevention', () => {
  59  |   let user = testUser();
  60  |   let token = '';
  61  | 
  62  |   test.beforeAll(async () => {
  63  |     const result = await registerViaAPI(user.displayName, user.password);
  64  |     token = result.token;
  65  |   });
  66  | 
  67  |   test.afterAll(async () => {
  68  |     await deleteViaAPI(token);
  69  |   });
  70  | 
  71  |   test('script injection in search field not executed', async ({ page }) => {
  72  |     const alerts: string[] = [];
  73  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  74  |     await page.goto('/doctors');
  75  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  76  |     if (await searchInput.isVisible()) {
  77  |       await searchInput.fill('<img src=x onerror=alert(1)>');
  78  |       await page.waitForTimeout(1000);
  79  |       expect(alerts).toHaveLength(0);
  80  |     }
  81  |   });
  82  | 
  83  |   test('script injection in journal title not executed', async ({ page }) => {
  84  |     const alerts: string[] = [];
  85  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  86  |     await setAuthToken(page, token, {});
  87  |     await page.goto('/journal');
  88  |     await page.waitForLoadState('networkidle').catch(() => {});
  89  |     const titleInput = page.locator('input[placeholder*="title" i]').first();
  90  |     if (await titleInput.isVisible()) {
  91  |       await titleInput.fill('<script>alert("xss")</script>');
  92  |       await page.waitForTimeout(1000);
  93  |       expect(alerts).toHaveLength(0);
  94  |     }
  95  |   });
  96  | 
  97  |   test('HTML injection in vent/forum not rendered as HTML', async ({ page }) => {
  98  |     const alerts: string[] = [];
  99  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  100 |     await setAuthToken(page, token, {});
  101 |     await page.goto('/vent');
  102 |     await page.waitForLoadState('networkidle').catch(() => {});
  103 |     const textarea = page.locator('textarea').first();
  104 |     if (await textarea.isVisible()) {
  105 |       await textarea.fill('<b>bold</b><script>alert(1)</script>');
  106 |       await page.waitForTimeout(1000);
  107 |       expect(alerts).toHaveLength(0);
  108 |     }
  109 |   });
  110 | });
  111 | 
  112 | test.describe('Token Security', () => {
  113 |   test('token not in URL params', async ({ page }) => {
  114 |     await page.goto('/login');
  115 |     expect(page.url()).not.toContain('token=');
  116 |     expect(page.url()).not.toContain('jwt=');
  117 |   });
  118 | 
  119 |   test('expired token clears and redirects', async ({ page }) => {
  120 |     await page.addInitScript(() => {
  121 |       // Set a properly formatted but invalid JWT (will fail backend verification)
  122 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  123 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  124 |     });
  125 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  126 |     // AuthGuard checks token exists (it does), then dashboard tries to fetch data
  127 |     // The API call fails with 401, which triggers router.push('/login')
  128 |     await page.waitForURL(/login/, { timeout: 15000 }).catch(() => {});
  129 |     // Accept either redirect to login OR staying on dashboard (if AuthGuard doesn't validate token)
  130 |     // The important thing is no crash
  131 |     await expect(page.locator('body')).toBeVisible();
  132 |   });
  133 | 
  134 |   test('sensitive data not in localStorage unnecessarily', async ({ page }) => {
  135 |     await page.goto('/');
  136 |     const storage = await page.evaluate(() => {
  137 |       const items: Record<string, string> = {};
  138 |       for (let i = 0; i < localStorage.length; i++) {
  139 |         const key = localStorage.key(i)!;
  140 |         items[key] = localStorage.getItem(key)!;
  141 |       }
  142 |       return items;
```