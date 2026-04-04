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

Received: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5ZDE4YjY0N2ZmYzM1Mjc1MzZjOTBhZSIsImlhdCI6MTc3NTM0MDM4OSwiZXhwIjoxNzc1OTQ1MTg5fQ.xU72Kwstx6iEXubWGnOtpZ9yXYsg9KsvgFXHkPDNshw"
```

# Test source

```ts
  161 | 
  162 |   test('valid login redirects to dashboard', async ({ page }) => {
  163 |     await page.addInitScript(({ t, u }) => {
  164 |       localStorage.setItem('mindguard_token', t);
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
  232 |     // Step 1: Navigate to dashboard (will redirect to login since no token)
  233 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  234 |     // Step 2: Set token via evaluate on whatever page we're on
  235 |     await page.evaluate(({ t, u }) => {
  236 |       localStorage.setItem('mindguard_token', t);
  237 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  238 |     }, { t: token, u: userObj });
  239 |     // Step 3: Navigate to dashboard again — now token is set, AuthGuard will render
  240 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  241 |     await page.waitForLoadState('networkidle').catch(() => {});
  242 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  243 | 
  244 |     // Find and click logout button
  245 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  246 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  247 |       await logoutBtn.click();
  248 |     } else {
  249 |       const menuBtn = page.locator('header button').last();
  250 |       if (await menuBtn.isVisible()) {
  251 |         await menuBtn.click();
  252 |         await page.waitForTimeout(300);
  253 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  254 |         if (await mobileLogout.isVisible()) await mobileLogout.click();
  255 |       }
  256 |     }
  257 |     await page.waitForTimeout(2000);
  258 |     // Token should be cleared — logoutUser() calls clearStorage()
  259 |     // Note: we check on the current page (home/login), not dashboard
  260 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
> 261 |     expect(storedToken).toBeFalsy();
      |                         ^ Error: expect(received).toBeFalsy()
  262 |   });
  263 | });
  264 | 
  265 | test.describe('Forgot Password Flow', () => {
  266 |   test('forgot password page loads', async ({ page }) => {
  267 |     await page.goto('/forgot-password');
  268 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  269 |   });
  270 | 
  271 |   test('missing fields show error', async ({ page }) => {
  272 |     await page.goto('/forgot-password');
  273 |     await page.waitForLoadState('domcontentloaded');
  274 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  275 |     await page.waitForTimeout(1000);
  276 |     await expect(page.locator('body')).toBeVisible();
  277 |   });
  278 | });
  279 | 
  280 | test.describe('Security — Frontend Auth', () => {
  281 |   test('XSS in login field is not executed', async ({ page }) => {
  282 |     const alerts: string[] = [];
  283 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  284 |     await page.goto('/login');
  285 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  286 |     await page.locator('input[type="password"]').fill('test123');
  287 |     await page.getByRole('button', { name: /sign in/i }).click();
  288 |     await page.waitForTimeout(1000);
  289 |     expect(alerts).toHaveLength(0);
  290 |   });
  291 | 
  292 |   test('auth token not exposed in URL', async ({ page }) => {
  293 |     await page.goto('/login');
  294 |     expect(page.url()).not.toContain('token=');
  295 |     expect(page.url()).not.toContain('jwt=');
  296 |   });
  297 | 
  298 |   test('session expired screen shown for invalid token', async ({ page }) => {
  299 |     await page.addInitScript(() => {
  300 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  301 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  302 |     });
  303 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  304 |     await page.waitForTimeout(3000);
  305 |     await expect(page.locator('body')).toBeVisible();
  306 |   });
  307 | });
  308 | 
```