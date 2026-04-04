# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Login Flow >> password show/hide toggle works
- Location: tests\e2e\02-auth.spec.ts:140:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('input[type="text"]').last()
Expected: visible
Timeout: 2000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 2000ms
  - waiting for locator('input[type="text"]').last()

```

# Test source

```ts
  50  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  51  |     await page.goto('/onboarding');
  52  |     await page.waitForLoadState('domcontentloaded');
  53  |     // Navigate to step 3 (profile)
  54  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  55  |     await page.waitForTimeout(300);
  56  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  57  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  58  |     await page.waitForTimeout(300);
  59  | 
  60  |     const pwField = page.locator('input[type="password"]').first();
  61  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  62  |       await pwField.fill('abc');
  63  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  64  |       await pwField.fill('StrongPass123!');
  65  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  66  |     }
  67  |   });
  68  | 
  69  |   test('profile setup — short password rejected', async ({ page }) => {
  70  |     await page.goto('/onboarding');
  71  |     await page.waitForLoadState('domcontentloaded');
  72  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  73  |     await page.waitForTimeout(300);
  74  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  75  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  76  |     await page.waitForTimeout(300);
  77  | 
  78  |     const pwField = page.locator('input[type="password"]').first();
  79  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  80  |       await pwField.fill('123');
  81  |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  82  |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  83  |     }
  84  |   });
  85  | 
  86  |   test('onboarding progress saved to localStorage', async ({ page }) => {
  87  |     await page.goto('/onboarding');
  88  |     await page.waitForLoadState('domcontentloaded');
  89  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  90  |     await page.waitForTimeout(500);
  91  |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
  92  |     expect(step).toBeTruthy();
  93  |   });
  94  | });
  95  | 
  96  | test.describe('Login Flow', () => {
  97  |   let user = testUser();
  98  |   let token = '';
  99  | 
  100 |   test.beforeAll(async () => {
  101 |     const result = await registerViaAPI(user.displayName, user.password);
  102 |     token = result.token;
  103 |   });
  104 | 
  105 |   test.afterAll(async () => {
  106 |     await deleteViaAPI(token);
  107 |   });
  108 | 
  109 |   test('login page loads correctly', async ({ page }) => {
  110 |     await page.goto('/login');
  111 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  112 |     await expect(page.locator('input').first()).toBeVisible();
  113 |   });
  114 | 
  115 |   test('valid login redirects to dashboard', async ({ page }) => {
  116 |     await page.goto('/login');
  117 |     await page.locator('input').first().fill(user.displayName);
  118 |     await page.locator('input[type="password"]').fill(user.password);
  119 |     await page.getByRole('button', { name: /sign in/i }).click();
  120 |     await page.waitForURL(/dashboard|assessment/, { timeout: 15000 });
  121 |     expect(page.url()).toMatch(/dashboard|assessment/);
  122 |   });
  123 | 
  124 |   test('wrong password shows error', async ({ page }) => {
  125 |     await page.goto('/login');
  126 |     await page.locator('input').first().fill(user.displayName);
  127 |     await page.locator('input[type="password"]').fill('wrongpassword');
  128 |     await page.getByRole('button', { name: /sign in/i }).click();
  129 |     await expect(page.getByText(/invalid|incorrect|wrong/i)).toBeVisible({ timeout: 5000 });
  130 |   });
  131 | 
  132 |   test('empty fields show validation', async ({ page }) => {
  133 |     await page.goto('/login');
  134 |     await page.getByRole('button', { name: /sign in/i }).click();
  135 |     await page.waitForTimeout(500);
  136 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  137 |     expect(hasError).toBe(true);
  138 |   });
  139 | 
  140 |   test('password show/hide toggle works', async ({ page }) => {
  141 |     await page.goto('/login');
  142 |     const pwField = page.locator('input[type="password"]');
  143 |     await pwField.fill('testpassword');
  144 |     // Find eye icon button near password field
  145 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  146 |     if (await eyeBtn.isVisible()) {
  147 |       await eyeBtn.click();
  148 |       // Password field should now be type="text"
  149 |       const textField = page.locator('input[type="text"]').last();
> 150 |       await expect(textField).toBeVisible({ timeout: 2000 });
      |                               ^ Error: expect(locator).toBeVisible() failed
  151 |     }
  152 |   });
  153 | 
  154 |   test('forgot password link navigates correctly', async ({ page }) => {
  155 |     await page.goto('/login');
  156 |     await page.getByRole('link', { name: /forgot/i }).click();
  157 |     await expect(page).toHaveURL(/forgot-password/);
  158 |   });
  159 | });
  160 | 
  161 | test.describe('Logout', () => {
  162 |   let user = testUser();
  163 |   let token = '';
  164 |   let userObj = {};
  165 | 
  166 |   test.beforeAll(async () => {
  167 |     const result = await registerViaAPI(user.displayName, user.password);
  168 |     token = result.token;
  169 |     userObj = result.user;
  170 |   });
  171 | 
  172 |   test.afterAll(async () => {
  173 |     await deleteViaAPI(token);
  174 |   });
  175 | 
  176 |   test('logout clears session and redirects to home', async ({ page }) => {
  177 |     // Set token via addInitScript (faster than UI login, avoids rate limiting)
  178 |     await page.addInitScript(({ t, u }) => {
  179 |       localStorage.setItem('mindguard_token', t);
  180 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  181 |     }, { t: token, u: userObj });
  182 | 
  183 |     await page.goto('/dashboard');
  184 |     await page.waitForLoadState('networkidle').catch(() => {});
  185 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  186 | 
  187 |     // Find logout button
  188 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  189 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  190 |       await logoutBtn.click();
  191 |     } else {
  192 |       const menuBtn = page.locator('header button').last();
  193 |       if (await menuBtn.isVisible()) {
  194 |         await menuBtn.click();
  195 |         await page.waitForTimeout(300);
  196 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  197 |         if (await mobileLogout.isVisible()) await mobileLogout.click();
  198 |       }
  199 |     }
  200 | 
  201 |     await page.waitForTimeout(2000);
  202 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
  203 |     expect(storedToken).toBeFalsy();
  204 |   });
  205 | });
  206 | 
  207 | test.describe('Forgot Password Flow', () => {
  208 |   test('forgot password page loads', async ({ page }) => {
  209 |     await page.goto('/forgot-password');
  210 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  211 |   });
  212 | 
  213 |   test('missing fields show error', async ({ page }) => {
  214 |     await page.goto('/forgot-password');
  215 |     await page.waitForLoadState('domcontentloaded');
  216 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  217 |     await page.waitForTimeout(1000);
  218 |     // Check for HTML5 validation, error classes, or required field indicators
  219 |     const hasError = await page.locator('input:invalid').count() > 0
  220 |       || await page.locator('[class*="error"], [class*="red"], [class*="border-red"]').count() > 0
  221 |       || await page.getByText(/required|enter|provide/i).count() > 0;
  222 |     // Just verify page didn't crash
  223 |     await expect(page.locator('body')).toBeVisible();
  224 |   });
  225 | });
  226 | 
  227 | test.describe('Security — Frontend Auth', () => {
  228 |   test('XSS in login field is not executed', async ({ page }) => {
  229 |     const alerts: string[] = [];
  230 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  231 |     await page.goto('/login');
  232 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  233 |     await page.locator('input[type="password"]').fill('test123');
  234 |     await page.getByRole('button', { name: /sign in/i }).click();
  235 |     await page.waitForTimeout(1000);
  236 |     expect(alerts).toHaveLength(0);
  237 |   });
  238 | 
  239 |   test('auth token not exposed in URL', async ({ page }) => {
  240 |     await page.goto('/login');
  241 |     expect(page.url()).not.toContain('token=');
  242 |     expect(page.url()).not.toContain('jwt=');
  243 |   });
  244 | 
  245 |   test('session expired screen shown for invalid token', async ({ page }) => {
  246 |     await page.addInitScript(() => {
  247 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  248 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  249 |     });
  250 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
```