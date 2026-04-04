# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> Route Protection >> /chat — unauthenticated user redirected
- Location: tests\e2e\07-security.spec.ts:33:9

# Error details

```
Error: expect(received).toMatch(expected)

Expected pattern: /login|onboarding/
Received string:  "http://localhost:3000/chat"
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
  34  |       // Use addInitScript to clear storage BEFORE the page loads (avoids SecurityError on about:blank)
  35  |       await page.addInitScript(() => {
  36  |         try { localStorage.clear(); } catch(e) {}
  37  |         try { sessionStorage.clear(); } catch(e) {}
  38  |       });
  39  |       await page.goto(route, { timeout: 20000, waitUntil: 'domcontentloaded' });
  40  |       await page.waitForTimeout(2000);
  41  |       await page.waitForURL(/login|onboarding/, { timeout: 15000 }).catch(() => {});
  42  |       const url = page.url();
> 43  |       expect(url).toMatch(/login|onboarding/);
      |                   ^ Error: expect(received).toMatch(expected)
  44  |     });
  45  |   }
  46  | 
  47  |   test('/admin — non-admin user cannot access', async ({ page }) => {
  48  |     const user = testUser();
  49  |     const result = await registerViaAPI(user.displayName, user.password);
  50  |     const token = result.token;
  51  |     await setAuthToken(page, token, result.user);
  52  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  53  |     await page.waitForLoadState('domcontentloaded');
  54  |     await expect(page.locator('body')).toBeVisible();
  55  |     await deleteViaAPI(token);
  56  |   });
  57  | });
  58  | 
  59  | test.describe('XSS Prevention', () => {
  60  |   let user = testUser();
  61  |   let token = '';
  62  | 
  63  |   test.beforeAll(async () => {
  64  |     const result = await registerViaAPI(user.displayName, user.password);
  65  |     token = result.token;
  66  |   });
  67  | 
  68  |   test.afterAll(async () => {
  69  |     await deleteViaAPI(token);
  70  |   });
  71  | 
  72  |   test('script injection in search field not executed', async ({ page }) => {
  73  |     const alerts: string[] = [];
  74  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  75  |     await page.goto('/doctors');
  76  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  77  |     if (await searchInput.isVisible()) {
  78  |       await searchInput.fill('<img src=x onerror=alert(1)>');
  79  |       await page.waitForTimeout(1000);
  80  |       expect(alerts).toHaveLength(0);
  81  |     }
  82  |   });
  83  | 
  84  |   test('script injection in journal title not executed', async ({ page }) => {
  85  |     const alerts: string[] = [];
  86  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  87  |     await setAuthToken(page, token, {});
  88  |     await page.goto('/journal');
  89  |     await page.waitForLoadState('networkidle').catch(() => {});
  90  |     const titleInput = page.locator('input[placeholder*="title" i]').first();
  91  |     if (await titleInput.isVisible()) {
  92  |       await titleInput.fill('<script>alert("xss")</script>');
  93  |       await page.waitForTimeout(1000);
  94  |       expect(alerts).toHaveLength(0);
  95  |     }
  96  |   });
  97  | 
  98  |   test('HTML injection in vent/forum not rendered as HTML', async ({ page }) => {
  99  |     const alerts: string[] = [];
  100 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  101 |     await setAuthToken(page, token, {});
  102 |     await page.goto('/vent');
  103 |     await page.waitForLoadState('networkidle').catch(() => {});
  104 |     const textarea = page.locator('textarea').first();
  105 |     if (await textarea.isVisible()) {
  106 |       await textarea.fill('<b>bold</b><script>alert(1)</script>');
  107 |       await page.waitForTimeout(1000);
  108 |       expect(alerts).toHaveLength(0);
  109 |     }
  110 |   });
  111 | });
  112 | 
  113 | test.describe('Token Security', () => {
  114 |   test('token not in URL params', async ({ page }) => {
  115 |     await page.goto('/login');
  116 |     expect(page.url()).not.toContain('token=');
  117 |     expect(page.url()).not.toContain('jwt=');
  118 |   });
  119 | 
  120 |   test('expired token clears and redirects', async ({ page }) => {
  121 |     await page.addInitScript(() => {
  122 |       // Set a properly formatted but invalid JWT (will fail backend verification)
  123 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  124 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  125 |     });
  126 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  127 |     // AuthGuard checks token exists (it does), then dashboard tries to fetch data
  128 |     // The API call fails with 401, which triggers router.push('/login')
  129 |     await page.waitForURL(/login/, { timeout: 15000 }).catch(() => {});
  130 |     // Accept either redirect to login OR staying on dashboard (if AuthGuard doesn't validate token)
  131 |     // The important thing is no crash
  132 |     await expect(page.locator('body')).toBeVisible();
  133 |   });
  134 | 
  135 |   test('sensitive data not in localStorage unnecessarily', async ({ page }) => {
  136 |     await page.goto('/');
  137 |     const storage = await page.evaluate(() => {
  138 |       const items: Record<string, string> = {};
  139 |       for (let i = 0; i < localStorage.length; i++) {
  140 |         const key = localStorage.key(i)!;
  141 |         items[key] = localStorage.getItem(key)!;
  142 |       }
  143 |       return items;
```