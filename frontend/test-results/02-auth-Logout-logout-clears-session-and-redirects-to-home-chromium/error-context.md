# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Logout >> logout clears session and redirects to home
- Location: tests\e2e\02-auth.spec.ts:230:7

# Error details

```
Error: expect(received).toBeFalsy()

Received: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5ZDE5ZDJiNGZlYjZjZDFhYmQzYTI2MSIsImlhdCI6MTc3NTM0NDk0MCwiZXhwIjoxNzc1OTQ5NzQwfQ.OO7xjnoo6mfivcmL0hpUTwXiz_8LT0X3H8gI9EkScNI"
```

# Test source

```ts
  165 |     }, { t: token, u: { displayName: user.displayName } });
  166 |     await page.goto('/dashboard');
  167 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  168 |   });
  169 | 
  170 |   test('wrong password shows error', async ({ page }) => {
  171 |     await page.goto('/login');
  172 |     await page.locator('input').first().fill(user.displayName);
  173 |     await page.locator('input[type="password"]').fill('wrongpassword');
  174 |     await page.getByRole('button', { name: /sign in/i }).click();
  175 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  176 |     await page.waitForTimeout(4000);
  177 |     // Check URL stayed on login (not redirected to dashboard)
  178 |     const url = page.url();
  179 |     const stayedOnLogin = url.includes('/login');
  180 |     // Check for any error indicator
  181 |     const hasError = await page.locator('[class*="red"]').count() > 0
  182 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  183 |     // Either stayed on login (error occurred) OR error text visible
  184 |     expect(stayedOnLogin || hasError).toBe(true);
  185 |   });
  186 | 
  187 |   test('empty fields show validation', async ({ page }) => {
  188 |     await page.goto('/login');
  189 |     await page.getByRole('button', { name: /sign in/i }).click();
  190 |     await page.waitForTimeout(500);
  191 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  192 |     expect(hasError).toBe(true);
  193 |   });
  194 | 
  195 |   test('password show/hide toggle works', async ({ page }) => {
  196 |     await page.goto('/login');
  197 |     const pwField = page.locator('input[type="password"]');
  198 |     await pwField.fill('testpassword');
  199 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  200 |     if (await eyeBtn.isVisible()) {
  201 |       await eyeBtn.click();
  202 |       await page.waitForTimeout(300);
  203 |       const inputValue = await page.locator('input').last().inputValue();
  204 |       expect(inputValue).toBeTruthy();
  205 |     }
  206 |   });
  207 | 
  208 |   test('forgot password link navigates correctly', async ({ page }) => {
  209 |     await page.goto('/login');
  210 |     await page.getByRole('link', { name: /forgot/i }).click();
  211 |     await expect(page).toHaveURL(/forgot-password/);
  212 |   });
  213 | });
  214 | 
  215 | test.describe('Logout', () => {
  216 |   let user = testUser();
  217 |   let token = '';
  218 |   let userObj = {};
  219 | 
  220 |   test.beforeAll(async () => {
  221 |     const result = await registerViaAPI(user.displayName, user.password);
  222 |     token = result.token;
  223 |     userObj = result.user;
  224 |   });
  225 | 
  226 |   test.afterAll(async () => {
  227 |     await deleteViaAPI(token);
  228 |   });
  229 | 
  230 |   test('logout clears session and redirects to home', async ({ page }) => {
  231 |     await page.addInitScript(({ t, u }) => {
  232 |       localStorage.setItem('mindguard_token', t);
  233 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  234 |     }, { t: token, u: userObj });
  235 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  236 |     await page.waitForLoadState('networkidle').catch(() => {});
  237 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  238 | 
  239 |     // Wait for Navbar to render — it shows logout button when hasToken=true
  240 |     await page.waitForSelector('header', { timeout: 10000 }).catch(() => {});
  241 |     await page.waitForTimeout(1000);
  242 | 
  243 |     // Try desktop logout button (hidden sm:flex — visible on Desktop Chrome 1280px)
  244 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  245 |     const logoutVisible = await logoutBtn.isVisible({ timeout: 5000 }).catch(() => false);
  246 |     if (logoutVisible) {
  247 |       await logoutBtn.click();
  248 |     } else {
  249 |       // Mobile hamburger menu fallback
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
  261 |     // router.push('/') is client-side — wait for it
  262 |     await page.waitForTimeout(2000);
  263 |     // clearStorage() removes mindguard_token — verify it's gone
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