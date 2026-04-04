# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Logout >> logout clears session and redirects to home
- Location: tests\e2e\02-auth.spec.ts:215:7

# Error details

```
Error: expect(received).toBeFalsy()

Received: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5ZDE4MTJlNTgwZTZlM2ZmZDNlZDk2MSIsImlhdCI6MTc3NTMzNzc3NSwiZXhwIjoxNzc1OTQyNTc1fQ.ks8GUI95tbtiiS2Yta-PM4J4oc_sxkUYqOiQanUpX5I"
```

# Test source

```ts
  143 |     await expect(page.locator('input').first()).toBeVisible();
  144 |   });
  145 | 
  146 |   test('valid login redirects to dashboard', async ({ page }) => {
  147 |     await page.addInitScript(({ t, u }) => {
  148 |       localStorage.setItem('mindguard_token', t);
  149 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  150 |     }, { t: token, u: { displayName: user.displayName } });
  151 |     await page.goto('/dashboard');
  152 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  153 |   });
  154 | 
  155 |   test('wrong password shows error', async ({ page }) => {
  156 |     await page.goto('/login');
  157 |     await page.locator('input').first().fill(user.displayName);
  158 |     await page.locator('input[type="password"]').fill('wrongpassword');
  159 |     await page.getByRole('button', { name: /sign in/i }).click();
  160 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  161 |     await page.waitForTimeout(4000);
  162 |     // Check URL stayed on login (not redirected to dashboard)
  163 |     const url = page.url();
  164 |     const stayedOnLogin = url.includes('/login');
  165 |     // Check for any error indicator
  166 |     const hasError = await page.locator('[class*="red"]').count() > 0
  167 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  168 |     // Either stayed on login (error occurred) OR error text visible
  169 |     expect(stayedOnLogin || hasError).toBe(true);
  170 |   });
  171 | 
  172 |   test('empty fields show validation', async ({ page }) => {
  173 |     await page.goto('/login');
  174 |     await page.getByRole('button', { name: /sign in/i }).click();
  175 |     await page.waitForTimeout(500);
  176 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  177 |     expect(hasError).toBe(true);
  178 |   });
  179 | 
  180 |   test('password show/hide toggle works', async ({ page }) => {
  181 |     await page.goto('/login');
  182 |     const pwField = page.locator('input[type="password"]');
  183 |     await pwField.fill('testpassword');
  184 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  185 |     if (await eyeBtn.isVisible()) {
  186 |       await eyeBtn.click();
  187 |       await page.waitForTimeout(300);
  188 |       const inputValue = await page.locator('input').last().inputValue();
  189 |       expect(inputValue).toBeTruthy();
  190 |     }
  191 |   });
  192 | 
  193 |   test('forgot password link navigates correctly', async ({ page }) => {
  194 |     await page.goto('/login');
  195 |     await page.getByRole('link', { name: /forgot/i }).click();
  196 |     await expect(page).toHaveURL(/forgot-password/);
  197 |   });
  198 | });
  199 | 
  200 | test.describe('Logout', () => {
  201 |   let user = testUser();
  202 |   let token = '';
  203 |   let userObj = {};
  204 | 
  205 |   test.beforeAll(async () => {
  206 |     const result = await registerViaAPI(user.displayName, user.password);
  207 |     token = result.token;
  208 |     userObj = result.user;
  209 |   });
  210 | 
  211 |   test.afterAll(async () => {
  212 |     await deleteViaAPI(token);
  213 |   });
  214 | 
  215 |   test('logout clears session and redirects to home', async ({ page }) => {
  216 |     // Use addInitScript — safe now that AuthGuard uses router.replace (not window.location.href)
  217 |     await page.addInitScript(({ t, u }) => {
  218 |       localStorage.setItem('mindguard_token', t);
  219 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  220 |     }, { t: token, u: userObj });
  221 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  222 |     await page.waitForLoadState('networkidle').catch(() => {});
  223 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  224 | 
  225 |     // Find and click logout button
  226 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  227 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  228 |       await logoutBtn.click();
  229 |     } else {
  230 |       // Mobile: open hamburger menu first
  231 |       const menuBtn = page.locator('header button').last();
  232 |       if (await menuBtn.isVisible()) {
  233 |         await menuBtn.click();
  234 |         await page.waitForTimeout(300);
  235 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  236 |         if (await mobileLogout.isVisible()) await mobileLogout.click();
  237 |       }
  238 |     }
  239 |     // Wait for navigation to complete
  240 |     await page.waitForTimeout(2000);
  241 |     // Token should be cleared — logoutUser() calls clearStorage()
  242 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
> 243 |     expect(storedToken).toBeFalsy();
      |                         ^ Error: expect(received).toBeFalsy()
  244 |   });
  245 | });
  246 | 
  247 | test.describe('Forgot Password Flow', () => {
  248 |   test('forgot password page loads', async ({ page }) => {
  249 |     await page.goto('/forgot-password');
  250 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  251 |   });
  252 | 
  253 |   test('missing fields show error', async ({ page }) => {
  254 |     await page.goto('/forgot-password');
  255 |     await page.waitForLoadState('domcontentloaded');
  256 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  257 |     await page.waitForTimeout(1000);
  258 |     await expect(page.locator('body')).toBeVisible();
  259 |   });
  260 | });
  261 | 
  262 | test.describe('Security — Frontend Auth', () => {
  263 |   test('XSS in login field is not executed', async ({ page }) => {
  264 |     const alerts: string[] = [];
  265 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  266 |     await page.goto('/login');
  267 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  268 |     await page.locator('input[type="password"]').fill('test123');
  269 |     await page.getByRole('button', { name: /sign in/i }).click();
  270 |     await page.waitForTimeout(1000);
  271 |     expect(alerts).toHaveLength(0);
  272 |   });
  273 | 
  274 |   test('auth token not exposed in URL', async ({ page }) => {
  275 |     await page.goto('/login');
  276 |     expect(page.url()).not.toContain('token=');
  277 |     expect(page.url()).not.toContain('jwt=');
  278 |   });
  279 | 
  280 |   test('session expired screen shown for invalid token', async ({ page }) => {
  281 |     await page.addInitScript(() => {
  282 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  283 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  284 |     });
  285 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  286 |     await page.waitForTimeout(3000);
  287 |     await expect(page.locator('body')).toBeVisible();
  288 |   });
  289 | });
  290 | 
```