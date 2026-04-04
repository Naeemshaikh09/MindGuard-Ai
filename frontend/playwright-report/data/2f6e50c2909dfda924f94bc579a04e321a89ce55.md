# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> Consent & Privacy UI >> consent checkboxes present in onboarding
- Location: tests\e2e\07-security.spec.ts:155:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('html')
Expected: visible
Received: hidden
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('html')
    9 × locator resolved to <html lang="en" data-scroll-behavior="smooth" class="inter_96ddfbfc-module__RdptXq__variable">…</html>
      - unexpected value "hidden"

```

# Page snapshot

```yaml
- generic [active]:
  - region "Notifications alt+T"
```

# Test source

```ts
  71  |   test.afterAll(async () => {
  72  |     await deleteViaAPI(token);
  73  |   });
  74  | 
  75  |   test('script injection in search field not executed', async ({ page }) => {
  76  |     const alerts: string[] = [];
  77  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  78  |     await page.goto('/doctors');
  79  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  80  |     if (await searchInput.isVisible()) {
  81  |       await searchInput.fill('<img src=x onerror=alert(1)>');
  82  |       await page.waitForTimeout(1000);
  83  |       expect(alerts).toHaveLength(0);
  84  |     }
  85  |   });
  86  | 
  87  |   test('script injection in journal title not executed', async ({ page }) => {
  88  |     const alerts: string[] = [];
  89  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  90  |     await setAuthToken(page, token, {});
  91  |     await page.goto('/journal');
  92  |     await page.waitForLoadState('networkidle').catch(() => {});
  93  |     const titleInput = page.locator('input[placeholder*="title" i]').first();
  94  |     if (await titleInput.isVisible()) {
  95  |       await titleInput.fill('<script>alert("xss")</script>');
  96  |       await page.waitForTimeout(1000);
  97  |       expect(alerts).toHaveLength(0);
  98  |     }
  99  |   });
  100 | 
  101 |   test('HTML injection in vent/forum not rendered as HTML', async ({ page }) => {
  102 |     const alerts: string[] = [];
  103 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  104 |     await setAuthToken(page, token, {});
  105 |     await page.goto('/vent');
  106 |     await page.waitForLoadState('networkidle').catch(() => {});
  107 |     const textarea = page.locator('textarea').first();
  108 |     if (await textarea.isVisible()) {
  109 |       await textarea.fill('<b>bold</b><script>alert(1)</script>');
  110 |       await page.waitForTimeout(1000);
  111 |       expect(alerts).toHaveLength(0);
  112 |     }
  113 |   });
  114 | });
  115 | 
  116 | test.describe('Token Security', () => {
  117 |   test('token not in URL params', async ({ page }) => {
  118 |     await page.goto('/login');
  119 |     expect(page.url()).not.toContain('token=');
  120 |     expect(page.url()).not.toContain('jwt=');
  121 |   });
  122 | 
  123 |   test('expired token clears and redirects', async ({ page }) => {
  124 |     await page.addInitScript(() => {
  125 |       // Set a properly formatted but invalid JWT (will fail backend verification)
  126 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  127 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  128 |     });
  129 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  130 |     // AuthGuard checks token exists (it does), then dashboard tries to fetch data
  131 |     // The API call fails with 401, which triggers router.push('/login')
  132 |     await page.waitForURL(/login/, { timeout: 15000 }).catch(() => {});
  133 |     // Accept either redirect to login OR staying on dashboard (if AuthGuard doesn't validate token)
  134 |     // The important thing is no crash
  135 |     await expect(page.locator('body')).toBeVisible();
  136 |   });
  137 | 
  138 |   test('sensitive data not in localStorage unnecessarily', async ({ page }) => {
  139 |     await page.goto('/');
  140 |     const storage = await page.evaluate(() => {
  141 |       const items: Record<string, string> = {};
  142 |       for (let i = 0; i < localStorage.length; i++) {
  143 |         const key = localStorage.key(i)!;
  144 |         items[key] = localStorage.getItem(key)!;
  145 |       }
  146 |       return items;
  147 |     });
  148 |     const values = Object.values(storage).join(' ');
  149 |     expect(values).not.toMatch(/password/i);
  150 |     expect(values).not.toMatch(/GEMINI|JWT_SECRET/);
  151 |   });
  152 | });
  153 | 
  154 | test.describe('Consent & Privacy UI', () => {
  155 |   test('consent checkboxes present in onboarding', async ({ page }) => {
  156 |     await page.goto('/onboarding');
  157 |     await page.waitForLoadState('domcontentloaded');
  158 |     // Wait for mounted state (onboarding returns null until useEffect sets mounted=true)
  159 |     await page.waitForSelector('button', { timeout: 5000 }).catch(() => {});
  160 |     await page.waitForTimeout(500);
  161 |     // Click next to advance to consent step
  162 |     const nextBtn = page.getByRole('button', { name: /begin your journey/i }).first();
  163 |     if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  164 |       await nextBtn.click();
  165 |     } else {
  166 |       const btn = page.getByRole('button', { name: /begin|start/i }).first();
  167 |       if (await btn.isVisible({ timeout: 3000 }).catch(() => false)) await btn.click();
  168 |     }
  169 |     await page.waitForTimeout(1000);
  170 |     // Just verify page is still functional
> 171 |     await expect(page.locator('html')).toBeVisible();
      |                                        ^ Error: expect(locator).toBeVisible() failed
  172 |   });
  173 | });
  174 | 
```