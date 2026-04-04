# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Logout >> logout clears session and redirects to home
- Location: tests\e2e\02-auth.spec.ts:225:7

# Error details

```
Error: expect(received).toBeFalsy()

Received: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5ZDE4ZjA5ZWIxODEwMWJiNzEzMTA1YSIsImlhdCI6MTc3NTM0MTMyMiwiZXhwIjoxNzc1OTQ2MTIyfQ.WU5aZYv6FoDtf8_UTmC012Liuz4TjhwD0grwKx4yom8"
```

# Test source

```ts
  155 | 
  156 |   test('valid login redirects to dashboard', async ({ page }) => {
  157 |     await page.addInitScript(({ t, u }) => {
  158 |       localStorage.setItem('mindguard_token', t);
  159 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  160 |     }, { t: token, u: { displayName: user.displayName } });
  161 |     await page.goto('/dashboard');
  162 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  163 |   });
  164 | 
  165 |   test('wrong password shows error', async ({ page }) => {
  166 |     await page.goto('/login');
  167 |     await page.locator('input').first().fill(user.displayName);
  168 |     await page.locator('input[type="password"]').fill('wrongpassword');
  169 |     await page.getByRole('button', { name: /sign in/i }).click();
  170 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  171 |     await page.waitForTimeout(4000);
  172 |     // Check URL stayed on login (not redirected to dashboard)
  173 |     const url = page.url();
  174 |     const stayedOnLogin = url.includes('/login');
  175 |     // Check for any error indicator
  176 |     const hasError = await page.locator('[class*="red"]').count() > 0
  177 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  178 |     // Either stayed on login (error occurred) OR error text visible
  179 |     expect(stayedOnLogin || hasError).toBe(true);
  180 |   });
  181 | 
  182 |   test('empty fields show validation', async ({ page }) => {
  183 |     await page.goto('/login');
  184 |     await page.getByRole('button', { name: /sign in/i }).click();
  185 |     await page.waitForTimeout(500);
  186 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  187 |     expect(hasError).toBe(true);
  188 |   });
  189 | 
  190 |   test('password show/hide toggle works', async ({ page }) => {
  191 |     await page.goto('/login');
  192 |     const pwField = page.locator('input[type="password"]');
  193 |     await pwField.fill('testpassword');
  194 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  195 |     if (await eyeBtn.isVisible()) {
  196 |       await eyeBtn.click();
  197 |       await page.waitForTimeout(300);
  198 |       const inputValue = await page.locator('input').last().inputValue();
  199 |       expect(inputValue).toBeTruthy();
  200 |     }
  201 |   });
  202 | 
  203 |   test('forgot password link navigates correctly', async ({ page }) => {
  204 |     await page.goto('/login');
  205 |     await page.getByRole('link', { name: /forgot/i }).click();
  206 |     await expect(page).toHaveURL(/forgot-password/);
  207 |   });
  208 | });
  209 | 
  210 | test.describe('Logout', () => {
  211 |   let user = testUser();
  212 |   let token = '';
  213 |   let userObj = {};
  214 | 
  215 |   test.beforeAll(async () => {
  216 |     const result = await registerViaAPI(user.displayName, user.password);
  217 |     token = result.token;
  218 |     userObj = result.user;
  219 |   });
  220 | 
  221 |   test.afterAll(async () => {
  222 |     await deleteViaAPI(token);
  223 |   });
  224 | 
  225 |   test('logout clears session and redirects to home', async ({ page }) => {
  226 |     // Set token before page loads using addInitScript
  227 |     // Note: window.location.replace in AuthGuard causes full reload, but addInitScript
  228 |     // re-runs on that reload too — so we need to set token BEFORE the first navigation
  229 |     await page.addInitScript(({ t, u }) => {
  230 |       localStorage.setItem('mindguard_token', t);
  231 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  232 |     }, { t: token, u: userObj });
  233 |     await page.goto('/dashboard', { waitUntil: 'networkidle' });
  234 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  235 | 
  236 |     // Find and click logout button — wait for Navbar to fully render
  237 |     await page.waitForTimeout(1000);
  238 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  239 |     if (await logoutBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
  240 |       await logoutBtn.click();
  241 |     } else {
  242 |       // Mobile: open hamburger menu first
  243 |       const menuBtn = page.locator('header button').last();
  244 |       if (await menuBtn.isVisible()) {
  245 |         await menuBtn.click();
  246 |         await page.waitForTimeout(300);
  247 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  248 |         if (await mobileLogout.isVisible()) await mobileLogout.click();
  249 |       }
  250 |     }
  251 |     // Wait for navigation after logout
  252 |     await page.waitForTimeout(2000);
  253 |     // Token should be cleared — logoutUser() calls clearStorage()
  254 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
> 255 |     expect(storedToken).toBeFalsy();
      |                         ^ Error: expect(received).toBeFalsy()
  256 |   });
  257 | });
  258 | 
  259 | test.describe('Forgot Password Flow', () => {
  260 |   test('forgot password page loads', async ({ page }) => {
  261 |     await page.goto('/forgot-password');
  262 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  263 |   });
  264 | 
  265 |   test('missing fields show error', async ({ page }) => {
  266 |     await page.goto('/forgot-password');
  267 |     await page.waitForLoadState('domcontentloaded');
  268 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  269 |     await page.waitForTimeout(1000);
  270 |     await expect(page.locator('body')).toBeVisible();
  271 |   });
  272 | });
  273 | 
  274 | test.describe('Security — Frontend Auth', () => {
  275 |   test('XSS in login field is not executed', async ({ page }) => {
  276 |     const alerts: string[] = [];
  277 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  278 |     await page.goto('/login');
  279 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  280 |     await page.locator('input[type="password"]').fill('test123');
  281 |     await page.getByRole('button', { name: /sign in/i }).click();
  282 |     await page.waitForTimeout(1000);
  283 |     expect(alerts).toHaveLength(0);
  284 |   });
  285 | 
  286 |   test('auth token not exposed in URL', async ({ page }) => {
  287 |     await page.goto('/login');
  288 |     expect(page.url()).not.toContain('token=');
  289 |     expect(page.url()).not.toContain('jwt=');
  290 |   });
  291 | 
  292 |   test('session expired screen shown for invalid token', async ({ page }) => {
  293 |     await page.addInitScript(() => {
  294 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  295 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  296 |     });
  297 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  298 |     await page.waitForTimeout(3000);
  299 |     await expect(page.locator('body')).toBeVisible();
  300 |   });
  301 | });
  302 | 
```