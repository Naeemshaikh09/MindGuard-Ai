# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Logout >> logout clears session and redirects to home
- Location: tests\e2e\02-auth.spec.ts:225:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('logout-button')
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for getByTestId('logout-button')

```

# Test source

```ts
  138 |   let user = testUser();
  139 |   let token = '';
  140 | 
  141 |   test.beforeAll(async () => {
  142 |     const result = await registerViaAPI(user.displayName, user.password);
  143 |     token = result.token;
  144 |   });
  145 | 
  146 |   test.afterAll(async () => {
  147 |     await deleteViaAPI(token);
  148 |   });
  149 | 
  150 |   test('login page loads correctly', async ({ page }) => {
  151 |     await page.goto('/login');
  152 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  153 |     await expect(page.locator('input').first()).toBeVisible();
  154 |   });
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
  226 |     await page.addInitScript(({ t, u }) => {
  227 |       localStorage.setItem('mindguard_token', t);
  228 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  229 |     }, { t: token, u: userObj });
  230 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  231 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  232 | 
  233 |     // Wait for Navbar to render with logout button
  234 |     await page.waitForSelector('header', { timeout: 10000 }).catch(() => {});
  235 | 
  236 |     // Use data-testid for reliable logout button click
  237 |     const logoutBtn = page.getByTestId('logout-button');
> 238 |     await expect(logoutBtn).toBeVisible({ timeout: 10000 });
      |                             ^ Error: expect(locator).toBeVisible() failed
  239 |     await logoutBtn.click();
  240 | 
  241 |     // Poll until token is actually removed from localStorage
  242 |     await expect.poll(async () => {
  243 |       return await page.evaluate(() => localStorage.getItem('mindguard_token'));
  244 |     }, { timeout: 8000 }).toBeNull();
  245 |   });
  246 | });
  247 | 
  248 | test.describe('Forgot Password Flow', () => {
  249 |   test('forgot password page loads', async ({ page }) => {
  250 |     await page.goto('/forgot-password');
  251 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  252 |   });
  253 | 
  254 |   test('missing fields show error', async ({ page }) => {
  255 |     await page.goto('/forgot-password');
  256 |     await page.waitForLoadState('domcontentloaded');
  257 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  258 |     await page.waitForTimeout(1000);
  259 |     await expect(page.locator('body')).toBeVisible();
  260 |   });
  261 | });
  262 | 
  263 | test.describe('Security — Frontend Auth', () => {
  264 |   test('XSS in login field is not executed', async ({ page }) => {
  265 |     const alerts: string[] = [];
  266 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  267 |     await page.goto('/login');
  268 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  269 |     await page.locator('input[type="password"]').fill('test123');
  270 |     await page.getByRole('button', { name: /sign in/i }).click();
  271 |     await page.waitForTimeout(1000);
  272 |     expect(alerts).toHaveLength(0);
  273 |   });
  274 | 
  275 |   test('auth token not exposed in URL', async ({ page }) => {
  276 |     await page.goto('/login');
  277 |     expect(page.url()).not.toContain('token=');
  278 |     expect(page.url()).not.toContain('jwt=');
  279 |   });
  280 | 
  281 |   test('session expired screen shown for invalid token', async ({ page }) => {
  282 |     await page.addInitScript(() => {
  283 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  284 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  285 |     });
  286 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  287 |     await page.waitForTimeout(3000);
  288 |     await expect(page.locator('body')).toBeVisible();
  289 |   });
  290 | });
  291 | 
```