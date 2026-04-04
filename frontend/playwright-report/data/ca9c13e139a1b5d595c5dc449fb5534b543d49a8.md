# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Logout >> logout clears session and redirects to home
- Location: tests\e2e\02-auth.spec.ts:231:7

# Error details

```
Error: expect(received).toBeFalsy()

Received: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5ZDE5ODJiNGVkNTIyZWMzZTY5OGQ5MiIsImlhdCI6MTc3NTM0MzY2MCwiZXhwIjoxNzc1OTQ4NDYwfQ.Q1xjcEROft07izZtz-klMjx_3io38j3wzTANtT8RbP8"
```

# Test source

```ts
  165 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  166 |     }, { t: token, u: { displayName: user.displayName } });
  167 |     await page.goto('/dashboard');
  168 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  169 |   });
  170 | 
  171 |   test('wrong password shows error', async ({ page }) => {
  172 |     await page.goto('/login');
  173 |     await page.locator('input').first().fill(user.displayName);
  174 |     await page.locator('input[type="password"]').fill('wrongpassword');
  175 |     await page.getByRole('button', { name: /sign in/i }).click();
  176 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  177 |     await page.waitForTimeout(4000);
  178 |     // Check URL stayed on login (not redirected to dashboard)
  179 |     const url = page.url();
  180 |     const stayedOnLogin = url.includes('/login');
  181 |     // Check for any error indicator
  182 |     const hasError = await page.locator('[class*="red"]').count() > 0
  183 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  184 |     // Either stayed on login (error occurred) OR error text visible
  185 |     expect(stayedOnLogin || hasError).toBe(true);
  186 |   });
  187 | 
  188 |   test('empty fields show validation', async ({ page }) => {
  189 |     await page.goto('/login');
  190 |     await page.getByRole('button', { name: /sign in/i }).click();
  191 |     await page.waitForTimeout(500);
  192 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  193 |     expect(hasError).toBe(true);
  194 |   });
  195 | 
  196 |   test('password show/hide toggle works', async ({ page }) => {
  197 |     await page.goto('/login');
  198 |     const pwField = page.locator('input[type="password"]');
  199 |     await pwField.fill('testpassword');
  200 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  201 |     if (await eyeBtn.isVisible()) {
  202 |       await eyeBtn.click();
  203 |       await page.waitForTimeout(300);
  204 |       const inputValue = await page.locator('input').last().inputValue();
  205 |       expect(inputValue).toBeTruthy();
  206 |     }
  207 |   });
  208 | 
  209 |   test('forgot password link navigates correctly', async ({ page }) => {
  210 |     await page.goto('/login');
  211 |     await page.getByRole('link', { name: /forgot/i }).click();
  212 |     await expect(page).toHaveURL(/forgot-password/);
  213 |   });
  214 | });
  215 | 
  216 | test.describe('Logout', () => {
  217 |   let user = testUser();
  218 |   let token = '';
  219 |   let userObj = {};
  220 | 
  221 |   test.beforeAll(async () => {
  222 |     const result = await registerViaAPI(user.displayName, user.password);
  223 |     token = result.token;
  224 |     userObj = result.user;
  225 |   });
  226 | 
  227 |   test.afterAll(async () => {
  228 |     await deleteViaAPI(token);
  229 |   });
  230 | 
  231 |   test('logout clears session and redirects to home', async ({ page }) => {
  232 |     await page.addInitScript(({ t, u }) => {
  233 |       localStorage.setItem('mindguard_token', t);
  234 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  235 |     }, { t: token, u: userObj });
  236 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  237 |     await page.waitForLoadState('networkidle').catch(() => {});
  238 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  239 | 
  240 |     // Wait for Navbar to render with the logged-in state
  241 |     await page.waitForSelector('header', { timeout: 10000 }).catch(() => {});
  242 |     await page.waitForTimeout(500);
  243 | 
  244 |     // Try desktop logout button first
  245 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  246 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  247 |       await logoutBtn.click();
  248 |     } else {
  249 |       // Try mobile hamburger menu
  250 |       const menuBtn = page.locator('header button').last();
  251 |       if (await menuBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  252 |         await menuBtn.click();
  253 |         await page.waitForTimeout(300);
  254 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  255 |         if (await mobileLogout.isVisible({ timeout: 2000 }).catch(() => false)) {
  256 |           await mobileLogout.click();
  257 |         }
  258 |       }
  259 |     }
  260 | 
  261 |     // Wait for navigation after logout (router.push('/') is client-side)
  262 |     await page.waitForTimeout(2000);
  263 |     // Token should be cleared — logoutUser() calls clearStorage()
  264 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
> 265 |     expect(storedToken).toBeFalsy();
      |                         ^ Error: expect(received).toBeFalsy()
  266 |   });
  267 | });
  268 | 
  269 | test.describe('Forgot Password Flow', () => {
  270 |   test('forgot password page loads', async ({ page }) => {
  271 |     await page.goto('/forgot-password');
  272 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  273 |   });
  274 | 
  275 |   test('missing fields show error', async ({ page }) => {
  276 |     await page.goto('/forgot-password');
  277 |     await page.waitForLoadState('domcontentloaded');
  278 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  279 |     await page.waitForTimeout(1000);
  280 |     await expect(page.locator('body')).toBeVisible();
  281 |   });
  282 | });
  283 | 
  284 | test.describe('Security — Frontend Auth', () => {
  285 |   test('XSS in login field is not executed', async ({ page }) => {
  286 |     const alerts: string[] = [];
  287 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  288 |     await page.goto('/login');
  289 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  290 |     await page.locator('input[type="password"]').fill('test123');
  291 |     await page.getByRole('button', { name: /sign in/i }).click();
  292 |     await page.waitForTimeout(1000);
  293 |     expect(alerts).toHaveLength(0);
  294 |   });
  295 | 
  296 |   test('auth token not exposed in URL', async ({ page }) => {
  297 |     await page.goto('/login');
  298 |     expect(page.url()).not.toContain('token=');
  299 |     expect(page.url()).not.toContain('jwt=');
  300 |   });
  301 | 
  302 |   test('session expired screen shown for invalid token', async ({ page }) => {
  303 |     await page.addInitScript(() => {
  304 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  305 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  306 |     });
  307 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  308 |     await page.waitForTimeout(3000);
  309 |     await expect(page.locator('body')).toBeVisible();
  310 |   });
  311 | });
  312 | 
```