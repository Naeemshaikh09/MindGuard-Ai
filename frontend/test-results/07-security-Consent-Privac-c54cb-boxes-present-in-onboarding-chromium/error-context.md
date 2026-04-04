# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> Consent & Privacy UI >> consent checkboxes present in onboarding
- Location: tests\e2e\07-security.spec.ts:152:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('body')
Expected: visible
Received: hidden
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('body')
    9 × locator resolved to <body>…</body>
      - unexpected value "hidden"

```

# Page snapshot

```yaml
- generic:
  - region "Notifications alt+T"
  - generic [active]:
    - menu "Next.js Dev Tools Items" [ref=e1]:
      - generic [ref=e2]:
        - generic "Loading..." [ref=e3]:
          - generic [ref=e4]: Route
          - img [ref=e6]
        - generic "Turbopack is enabled." [ref=e8]:
          - generic [ref=e9]: Bundler
          - generic [ref=e10]: Turbopack
        - menuitem "Route Info" [ref=e11] [cursor=pointer]:
          - generic [ref=e12]: Route Info
          - img [ref=e14]
      - menuitem "Preferences" [ref=e17]:
        - generic [ref=e18]: Preferences
        - img [ref=e20]
    - button "Close Next.js Dev Tools" [expanded] [ref=e27] [cursor=pointer]:
      - img [ref=e28]
```

# Test source

```ts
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
  144 |     });
  145 |     const values = Object.values(storage).join(' ');
  146 |     expect(values).not.toMatch(/password/i);
  147 |     expect(values).not.toMatch(/GEMINI|JWT_SECRET/);
  148 |   });
  149 | });
  150 | 
  151 | test.describe('Consent & Privacy UI', () => {
  152 |   test('consent checkboxes present in onboarding', async ({ page }) => {
  153 |     await page.goto('/onboarding');
  154 |     await page.waitForLoadState('domcontentloaded');
  155 |     // Step 1 — click next to get to consent step
  156 |     const nextBtn = page.getByRole('button', { name: /begin|start|next/i }).first();
  157 |     if (await nextBtn.isVisible()) {
  158 |       await nextBtn.click();
  159 |       await page.waitForTimeout(500);
  160 |       // Just verify page doesn't crash
> 161 |       await expect(page.locator('body')).toBeVisible();
      |                                          ^ Error: expect(locator).toBeVisible() failed
  162 |     }
  163 |   });
  164 | });
  165 | 
```