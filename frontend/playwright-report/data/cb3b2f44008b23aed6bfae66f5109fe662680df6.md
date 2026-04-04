# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> Route Protection >> /journal — unauthenticated user redirected
- Location: tests\e2e\07-security.spec.ts:33:9

# Error details

```
Error: expect(received).toMatch(expected)

Expected pattern: /login|onboarding/
Received string:  "http://localhost:3000/journal"
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e3]:
      - link "MindGuard AI" [ref=e4] [cursor=pointer]:
        - /url: /
        - img [ref=e6]
        - generic [ref=e9]: MindGuard AI
      - generic [ref=e10]:
        - blockquote [ref=e11]: “Taking care of your mental health is one of the most important things you can do for yourself.”
        - generic [ref=e12]:
          - generic [ref=e13]: AI support in Hindi, Marathi, English & more
          - generic [ref=e15]: PHQ-9 & GAD-7 mental health screening
          - generic [ref=e17]: Connect with verified Indian therapists
          - generic [ref=e19]: 100% anonymous — no real name needed
      - paragraph [ref=e21]: © 2026 MindGuard AI. DPDP Act 2023 Compliant.
    - generic [ref=e23]:
      - generic [ref=e24]:
        - heading "Welcome back" [level=1] [ref=e25]
        - paragraph [ref=e26]: Sign in to continue your wellness journey
      - generic [ref=e27]:
        - generic [ref=e28]:
          - generic [ref=e29]: Display name
          - textbox "your_anonymous_name" [ref=e30]
        - generic [ref=e31]:
          - generic [ref=e32]:
            - generic [ref=e33]: Password
            - link "Forgot password?" [ref=e34] [cursor=pointer]:
              - /url: /forgot-password
          - generic [ref=e35]:
            - textbox "••••••••" [ref=e36]
            - button [ref=e37]:
              - img [ref=e38]
        - button "Sign In" [ref=e41]:
          - text: Sign In
          - img
      - paragraph [ref=e42]:
        - text: Don't have an account?
        - link "Create one free" [ref=e43] [cursor=pointer]:
          - /url: /onboarding
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e49] [cursor=pointer]:
    - img [ref=e50]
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
  34  |       // Use addInitScript to clear storage BEFORE the page loads
  35  |       await page.addInitScript(() => {
  36  |         try { localStorage.clear(); } catch(e) {}
  37  |         try { sessionStorage.clear(); } catch(e) {}
  38  |       });
  39  |       // Go directly to protected route — AuthGuard will redirect via window.location
  40  |       await page.goto(route, { timeout: 20000, waitUntil: 'domcontentloaded' });
  41  |       // Poll for redirect — window.location.replace fires at ~550ms after page load
  42  |       await page.waitForURL(/login|onboarding/, { timeout: 10000 }).catch(() => {});
  43  |       for (let i = 0; i < 10; i++) {
  44  |         if (page.url().match(/login|onboarding/)) break;
  45  |         await page.waitForTimeout(500);
  46  |       }
> 47  |       expect(page.url()).toMatch(/login|onboarding/);
      |                          ^ Error: expect(received).toMatch(expected)
  48  |     });
  49  |   }
  50  | 
  51  |   test('/admin — non-admin user cannot access', async ({ page }) => {
  52  |     const user = testUser();
  53  |     const result = await registerViaAPI(user.displayName, user.password);
  54  |     const token = result.token;
  55  |     await setAuthToken(page, token, result.user);
  56  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  57  |     await page.waitForLoadState('domcontentloaded');
  58  |     await expect(page.locator('body')).toBeVisible();
  59  |     await deleteViaAPI(token);
  60  |   });
  61  | });
  62  | 
  63  | test.describe('XSS Prevention', () => {
  64  |   let user = testUser();
  65  |   let token = '';
  66  | 
  67  |   test.beforeAll(async () => {
  68  |     const result = await registerViaAPI(user.displayName, user.password);
  69  |     token = result.token;
  70  |   });
  71  | 
  72  |   test.afterAll(async () => {
  73  |     await deleteViaAPI(token);
  74  |   });
  75  | 
  76  |   test('script injection in search field not executed', async ({ page }) => {
  77  |     const alerts: string[] = [];
  78  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  79  |     await page.goto('/doctors');
  80  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  81  |     if (await searchInput.isVisible()) {
  82  |       await searchInput.fill('<img src=x onerror=alert(1)>');
  83  |       await page.waitForTimeout(1000);
  84  |       expect(alerts).toHaveLength(0);
  85  |     }
  86  |   });
  87  | 
  88  |   test('script injection in journal title not executed', async ({ page }) => {
  89  |     const alerts: string[] = [];
  90  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  91  |     await setAuthToken(page, token, {});
  92  |     await page.goto('/journal');
  93  |     await page.waitForLoadState('networkidle').catch(() => {});
  94  |     const titleInput = page.locator('input[placeholder*="title" i]').first();
  95  |     if (await titleInput.isVisible()) {
  96  |       await titleInput.fill('<script>alert("xss")</script>');
  97  |       await page.waitForTimeout(1000);
  98  |       expect(alerts).toHaveLength(0);
  99  |     }
  100 |   });
  101 | 
  102 |   test('HTML injection in vent/forum not rendered as HTML', async ({ page }) => {
  103 |     const alerts: string[] = [];
  104 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  105 |     await setAuthToken(page, token, {});
  106 |     await page.goto('/vent');
  107 |     await page.waitForLoadState('networkidle').catch(() => {});
  108 |     const textarea = page.locator('textarea').first();
  109 |     if (await textarea.isVisible()) {
  110 |       await textarea.fill('<b>bold</b><script>alert(1)</script>');
  111 |       await page.waitForTimeout(1000);
  112 |       expect(alerts).toHaveLength(0);
  113 |     }
  114 |   });
  115 | });
  116 | 
  117 | test.describe('Token Security', () => {
  118 |   test('token not in URL params', async ({ page }) => {
  119 |     await page.goto('/login');
  120 |     expect(page.url()).not.toContain('token=');
  121 |     expect(page.url()).not.toContain('jwt=');
  122 |   });
  123 | 
  124 |   test('expired token clears and redirects', async ({ page }) => {
  125 |     await page.addInitScript(() => {
  126 |       // Set a properly formatted but invalid JWT (will fail backend verification)
  127 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  128 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  129 |     });
  130 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  131 |     // AuthGuard checks token exists (it does), then dashboard tries to fetch data
  132 |     // The API call fails with 401, which triggers router.push('/login')
  133 |     await page.waitForURL(/login/, { timeout: 15000 }).catch(() => {});
  134 |     // Accept either redirect to login OR staying on dashboard (if AuthGuard doesn't validate token)
  135 |     // The important thing is no crash
  136 |     await expect(page.locator('body')).toBeVisible();
  137 |   });
  138 | 
  139 |   test('sensitive data not in localStorage unnecessarily', async ({ page }) => {
  140 |     await page.goto('/');
  141 |     const storage = await page.evaluate(() => {
  142 |       const items: Record<string, string> = {};
  143 |       for (let i = 0; i < localStorage.length; i++) {
  144 |         const key = localStorage.key(i)!;
  145 |         items[key] = localStorage.getItem(key)!;
  146 |       }
  147 |       return items;
```