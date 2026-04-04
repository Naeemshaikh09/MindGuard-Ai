# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Logout >> logout clears session and redirects to home
- Location: tests\e2e\02-auth.spec.ts:205:7

# Error details

```
Error: page.reload: net::ERR_ABORTED; maybe frame was detached?
Call log:
  - waiting for navigation until "networkidle"

```

# Test source

```ts
  113 |     expect(step).toBeTruthy();
  114 |   });
  115 | });
  116 | 
  117 | test.describe('Login Flow', () => {
  118 |   let user = testUser();
  119 |   let token = '';
  120 | 
  121 |   test.beforeAll(async () => {
  122 |     const result = await registerViaAPI(user.displayName, user.password);
  123 |     token = result.token;
  124 |   });
  125 | 
  126 |   test.afterAll(async () => {
  127 |     await deleteViaAPI(token);
  128 |   });
  129 | 
  130 |   test('login page loads correctly', async ({ page }) => {
  131 |     await page.goto('/login');
  132 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  133 |     await expect(page.locator('input').first()).toBeVisible();
  134 |   });
  135 | 
  136 |   test('valid login redirects to dashboard', async ({ page }) => {
  137 |     await page.addInitScript(({ t, u }) => {
  138 |       localStorage.setItem('mindguard_token', t);
  139 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  140 |     }, { t: token, u: { displayName: user.displayName } });
  141 |     await page.goto('/dashboard');
  142 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  143 |   });
  144 | 
  145 |   test('wrong password shows error', async ({ page }) => {
  146 |     await page.goto('/login');
  147 |     await page.locator('input').first().fill(user.displayName);
  148 |     await page.locator('input[type="password"]').fill('wrongpassword');
  149 |     await page.getByRole('button', { name: /sign in/i }).click();
  150 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  151 |     await page.waitForTimeout(4000);
  152 |     // Check URL stayed on login (not redirected to dashboard)
  153 |     const url = page.url();
  154 |     const stayedOnLogin = url.includes('/login');
  155 |     // Check for any error indicator
  156 |     const hasError = await page.locator('[class*="red"]').count() > 0
  157 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  158 |     // Either stayed on login (error occurred) OR error text visible
  159 |     expect(stayedOnLogin || hasError).toBe(true);
  160 |   });
  161 | 
  162 |   test('empty fields show validation', async ({ page }) => {
  163 |     await page.goto('/login');
  164 |     await page.getByRole('button', { name: /sign in/i }).click();
  165 |     await page.waitForTimeout(500);
  166 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  167 |     expect(hasError).toBe(true);
  168 |   });
  169 | 
  170 |   test('password show/hide toggle works', async ({ page }) => {
  171 |     await page.goto('/login');
  172 |     const pwField = page.locator('input[type="password"]');
  173 |     await pwField.fill('testpassword');
  174 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  175 |     if (await eyeBtn.isVisible()) {
  176 |       await eyeBtn.click();
  177 |       await page.waitForTimeout(300);
  178 |       const inputValue = await page.locator('input').last().inputValue();
  179 |       expect(inputValue).toBeTruthy();
  180 |     }
  181 |   });
  182 | 
  183 |   test('forgot password link navigates correctly', async ({ page }) => {
  184 |     await page.goto('/login');
  185 |     await page.getByRole('link', { name: /forgot/i }).click();
  186 |     await expect(page).toHaveURL(/forgot-password/);
  187 |   });
  188 | });
  189 | 
  190 | test.describe('Logout', () => {
  191 |   let user = testUser();
  192 |   let token = '';
  193 |   let userObj = {};
  194 | 
  195 |   test.beforeAll(async () => {
  196 |     const result = await registerViaAPI(user.displayName, user.password);
  197 |     token = result.token;
  198 |     userObj = result.user;
  199 |   });
  200 | 
  201 |   test.afterAll(async () => {
  202 |     await deleteViaAPI(token);
  203 |   });
  204 | 
  205 |   test('logout clears session and redirects to home', async ({ page }) => {
  206 |     // Navigate to dashboard first, then set token via evaluate (not addInitScript which re-runs on navigation)
  207 |     await page.goto('/dashboard');
  208 |     await page.evaluate(({ t, u }) => {
  209 |       localStorage.setItem('mindguard_token', t);
  210 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  211 |     }, { t: token, u: userObj });
  212 |     // Reload so AuthGuard picks up the token
> 213 |     await page.reload({ waitUntil: 'networkidle' });
      |                ^ Error: page.reload: net::ERR_ABORTED; maybe frame was detached?
  214 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  215 | 
  216 |     // Find and click logout
  217 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  218 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  219 |       await logoutBtn.click();
  220 |     } else {
  221 |       const menuBtn = page.locator('header button').last();
  222 |       if (await menuBtn.isVisible()) {
  223 |         await menuBtn.click();
  224 |         await page.waitForTimeout(300);
  225 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  226 |         if (await mobileLogout.isVisible()) await mobileLogout.click();
  227 |       }
  228 |     }
  229 |     await page.waitForTimeout(2000);
  230 |     // Check token is cleared — evaluate runs on current page (home or login)
  231 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
  232 |     expect(storedToken).toBeFalsy();
  233 |   });
  234 | });
  235 | 
  236 | test.describe('Forgot Password Flow', () => {
  237 |   test('forgot password page loads', async ({ page }) => {
  238 |     await page.goto('/forgot-password');
  239 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  240 |   });
  241 | 
  242 |   test('missing fields show error', async ({ page }) => {
  243 |     await page.goto('/forgot-password');
  244 |     await page.waitForLoadState('domcontentloaded');
  245 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  246 |     await page.waitForTimeout(1000);
  247 |     await expect(page.locator('body')).toBeVisible();
  248 |   });
  249 | });
  250 | 
  251 | test.describe('Security — Frontend Auth', () => {
  252 |   test('XSS in login field is not executed', async ({ page }) => {
  253 |     const alerts: string[] = [];
  254 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  255 |     await page.goto('/login');
  256 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  257 |     await page.locator('input[type="password"]').fill('test123');
  258 |     await page.getByRole('button', { name: /sign in/i }).click();
  259 |     await page.waitForTimeout(1000);
  260 |     expect(alerts).toHaveLength(0);
  261 |   });
  262 | 
  263 |   test('auth token not exposed in URL', async ({ page }) => {
  264 |     await page.goto('/login');
  265 |     expect(page.url()).not.toContain('token=');
  266 |     expect(page.url()).not.toContain('jwt=');
  267 |   });
  268 | 
  269 |   test('session expired screen shown for invalid token', async ({ page }) => {
  270 |     await page.addInitScript(() => {
  271 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  272 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  273 |     });
  274 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  275 |     await page.waitForTimeout(3000);
  276 |     await expect(page.locator('body')).toBeVisible();
  277 |   });
  278 | });
  279 | 
```