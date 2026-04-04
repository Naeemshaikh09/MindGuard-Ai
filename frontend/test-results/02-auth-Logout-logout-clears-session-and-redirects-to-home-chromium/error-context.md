# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Logout >> logout clears session and redirects to home
- Location: tests\e2e\02-auth.spec.ts:232:7

# Error details

```
Error: expect(received).toBeFalsy()

Received: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5ZDE4NWM2ZDI2NjIxNTg2YzBkZmVkMSIsImlhdCI6MTc3NTMzODk1MCwiZXhwIjoxNzc1OTQzNzUwfQ.Ff912ESsvj-ewOM5Ca0WZ9RTwASU9ykecMDOh8WS5A4"
```

# Test source

```ts
  162 | 
  163 |   test('valid login redirects to dashboard', async ({ page }) => {
  164 |     await page.addInitScript(({ t, u }) => {
  165 |       localStorage.setItem('mindguard_token', t);
  166 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  167 |     }, { t: token, u: { displayName: user.displayName } });
  168 |     await page.goto('/dashboard');
  169 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  170 |   });
  171 | 
  172 |   test('wrong password shows error', async ({ page }) => {
  173 |     await page.goto('/login');
  174 |     await page.locator('input').first().fill(user.displayName);
  175 |     await page.locator('input[type="password"]').fill('wrongpassword');
  176 |     await page.getByRole('button', { name: /sign in/i }).click();
  177 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  178 |     await page.waitForTimeout(4000);
  179 |     // Check URL stayed on login (not redirected to dashboard)
  180 |     const url = page.url();
  181 |     const stayedOnLogin = url.includes('/login');
  182 |     // Check for any error indicator
  183 |     const hasError = await page.locator('[class*="red"]').count() > 0
  184 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  185 |     // Either stayed on login (error occurred) OR error text visible
  186 |     expect(stayedOnLogin || hasError).toBe(true);
  187 |   });
  188 | 
  189 |   test('empty fields show validation', async ({ page }) => {
  190 |     await page.goto('/login');
  191 |     await page.getByRole('button', { name: /sign in/i }).click();
  192 |     await page.waitForTimeout(500);
  193 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  194 |     expect(hasError).toBe(true);
  195 |   });
  196 | 
  197 |   test('password show/hide toggle works', async ({ page }) => {
  198 |     await page.goto('/login');
  199 |     const pwField = page.locator('input[type="password"]');
  200 |     await pwField.fill('testpassword');
  201 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  202 |     if (await eyeBtn.isVisible()) {
  203 |       await eyeBtn.click();
  204 |       await page.waitForTimeout(300);
  205 |       const inputValue = await page.locator('input').last().inputValue();
  206 |       expect(inputValue).toBeTruthy();
  207 |     }
  208 |   });
  209 | 
  210 |   test('forgot password link navigates correctly', async ({ page }) => {
  211 |     await page.goto('/login');
  212 |     await page.getByRole('link', { name: /forgot/i }).click();
  213 |     await expect(page).toHaveURL(/forgot-password/);
  214 |   });
  215 | });
  216 | 
  217 | test.describe('Logout', () => {
  218 |   let user = testUser();
  219 |   let token = '';
  220 |   let userObj = {};
  221 | 
  222 |   test.beforeAll(async () => {
  223 |     const result = await registerViaAPI(user.displayName, user.password);
  224 |     token = result.token;
  225 |     userObj = result.user;
  226 |   });
  227 | 
  228 |   test.afterAll(async () => {
  229 |     await deleteViaAPI(token);
  230 |   });
  231 | 
  232 |   test('logout clears session and redirects to home', async ({ page }) => {
  233 |     // Navigate to dashboard, set token via evaluate (not addInitScript which re-runs on navigation)
  234 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  235 |     await page.evaluate(({ t, u }) => {
  236 |       localStorage.setItem('mindguard_token', t);
  237 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  238 |     }, { t: token, u: userObj });
  239 |     // Navigate again now that token is set
  240 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  241 |     await page.waitForLoadState('networkidle').catch(() => {});
  242 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  243 | 
  244 |     // Find and click logout button
  245 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  246 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  247 |       await logoutBtn.click();
  248 |     } else {
  249 |       // Mobile: open hamburger menu first
  250 |       const menuBtn = page.locator('header button').last();
  251 |       if (await menuBtn.isVisible()) {
  252 |         await menuBtn.click();
  253 |         await page.waitForTimeout(300);
  254 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  255 |         if (await mobileLogout.isVisible()) await mobileLogout.click();
  256 |       }
  257 |     }
  258 |     // Wait for navigation to complete
  259 |     await page.waitForTimeout(2000);
  260 |     // Token should be cleared — logoutUser() calls clearStorage()
  261 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
> 262 |     expect(storedToken).toBeFalsy();
      |                         ^ Error: expect(received).toBeFalsy()
  263 |   });
  264 | });
  265 | 
  266 | test.describe('Forgot Password Flow', () => {
  267 |   test('forgot password page loads', async ({ page }) => {
  268 |     await page.goto('/forgot-password');
  269 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  270 |   });
  271 | 
  272 |   test('missing fields show error', async ({ page }) => {
  273 |     await page.goto('/forgot-password');
  274 |     await page.waitForLoadState('domcontentloaded');
  275 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  276 |     await page.waitForTimeout(1000);
  277 |     await expect(page.locator('body')).toBeVisible();
  278 |   });
  279 | });
  280 | 
  281 | test.describe('Security — Frontend Auth', () => {
  282 |   test('XSS in login field is not executed', async ({ page }) => {
  283 |     const alerts: string[] = [];
  284 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  285 |     await page.goto('/login');
  286 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  287 |     await page.locator('input[type="password"]').fill('test123');
  288 |     await page.getByRole('button', { name: /sign in/i }).click();
  289 |     await page.waitForTimeout(1000);
  290 |     expect(alerts).toHaveLength(0);
  291 |   });
  292 | 
  293 |   test('auth token not exposed in URL', async ({ page }) => {
  294 |     await page.goto('/login');
  295 |     expect(page.url()).not.toContain('token=');
  296 |     expect(page.url()).not.toContain('jwt=');
  297 |   });
  298 | 
  299 |   test('session expired screen shown for invalid token', async ({ page }) => {
  300 |     await page.addInitScript(() => {
  301 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  302 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  303 |     });
  304 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  305 |     await page.waitForTimeout(3000);
  306 |     await expect(page.locator('body')).toBeVisible();
  307 |   });
  308 | });
  309 | 
```