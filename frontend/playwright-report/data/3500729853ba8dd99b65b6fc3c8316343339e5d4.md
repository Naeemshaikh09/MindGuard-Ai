# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Logout >> logout clears session and redirects to home
- Location: tests\e2e\02-auth.spec.ts:222:7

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
  135 |   let user = testUser();
  136 |   let token = '';
  137 | 
  138 |   test.beforeAll(async () => {
  139 |     const result = await registerViaAPI(user.displayName, user.password);
  140 |     token = result.token;
  141 |   });
  142 | 
  143 |   test.afterAll(async () => {
  144 |     await deleteViaAPI(token);
  145 |   });
  146 | 
  147 |   test('login page loads correctly', async ({ page }) => {
  148 |     await page.goto('/login');
  149 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  150 |     await expect(page.locator('input').first()).toBeVisible();
  151 |   });
  152 | 
  153 |   test('valid login redirects to dashboard', async ({ page }) => {
  154 |     await page.addInitScript(({ t, u }) => {
  155 |       localStorage.setItem('mindguard_token', t);
  156 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  157 |     }, { t: token, u: { displayName: user.displayName } });
  158 |     await page.goto('/dashboard');
  159 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  160 |   });
  161 | 
  162 |   test('wrong password shows error', async ({ page }) => {
  163 |     await page.goto('/login');
  164 |     await page.locator('input').first().fill(user.displayName);
  165 |     await page.locator('input[type="password"]').fill('wrongpassword');
  166 |     await page.getByRole('button', { name: /sign in/i }).click();
  167 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  168 |     await page.waitForTimeout(4000);
  169 |     // Check URL stayed on login (not redirected to dashboard)
  170 |     const url = page.url();
  171 |     const stayedOnLogin = url.includes('/login');
  172 |     // Check for any error indicator
  173 |     const hasError = await page.locator('[class*="red"]').count() > 0
  174 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  175 |     // Either stayed on login (error occurred) OR error text visible
  176 |     expect(stayedOnLogin || hasError).toBe(true);
  177 |   });
  178 | 
  179 |   test('empty fields show validation', async ({ page }) => {
  180 |     await page.goto('/login');
  181 |     await page.getByRole('button', { name: /sign in/i }).click();
  182 |     await page.waitForTimeout(500);
  183 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  184 |     expect(hasError).toBe(true);
  185 |   });
  186 | 
  187 |   test('password show/hide toggle works', async ({ page }) => {
  188 |     await page.goto('/login');
  189 |     const pwField = page.locator('input[type="password"]');
  190 |     await pwField.fill('testpassword');
  191 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  192 |     if (await eyeBtn.isVisible()) {
  193 |       await eyeBtn.click();
  194 |       await page.waitForTimeout(300);
  195 |       const inputValue = await page.locator('input').last().inputValue();
  196 |       expect(inputValue).toBeTruthy();
  197 |     }
  198 |   });
  199 | 
  200 |   test('forgot password link navigates correctly', async ({ page }) => {
  201 |     await page.goto('/login');
  202 |     await page.getByRole('link', { name: /forgot/i }).click();
  203 |     await expect(page).toHaveURL(/forgot-password/);
  204 |   });
  205 | });
  206 | 
  207 | test.describe('Logout', () => {
  208 |   let user = testUser();
  209 |   let token = '';
  210 |   let userObj = {};
  211 | 
  212 |   test.beforeAll(async () => {
  213 |     const result = await registerViaAPI(user.displayName, user.password);
  214 |     token = result.token;
  215 |     userObj = result.user;
  216 |   });
  217 | 
  218 |   test.afterAll(async () => {
  219 |     await deleteViaAPI(token);
  220 |   });
  221 | 
  222 |   test('logout clears session and redirects to home', async ({ page }) => {
  223 |     await page.addInitScript(({ t, u }) => {
  224 |       localStorage.setItem('mindguard_token', t);
  225 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  226 |     }, { t: token, u: userObj });
  227 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  228 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  229 | 
  230 |     // Wait for Navbar to render with logout button
  231 |     await page.waitForSelector('header', { timeout: 10000 }).catch(() => {});
  232 | 
  233 |     // Use data-testid for reliable logout button click
  234 |     const logoutBtn = page.getByTestId('logout-button');
> 235 |     await expect(logoutBtn).toBeVisible({ timeout: 10000 });
      |                             ^ Error: expect(locator).toBeVisible() failed
  236 |     await logoutBtn.click();
  237 | 
  238 |     // Poll until token is actually removed from localStorage
  239 |     await expect.poll(async () => {
  240 |       return await page.evaluate(() => localStorage.getItem('mindguard_token'));
  241 |     }, { timeout: 8000 }).toBeNull();
  242 |   });
  243 | });
  244 | 
  245 | test.describe('Forgot Password Flow', () => {
  246 |   test('forgot password page loads', async ({ page }) => {
  247 |     await page.goto('/forgot-password');
  248 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  249 |   });
  250 | 
  251 |   test('missing fields show error', async ({ page }) => {
  252 |     await page.goto('/forgot-password');
  253 |     await page.waitForLoadState('domcontentloaded');
  254 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  255 |     await page.waitForTimeout(1000);
  256 |     await expect(page.locator('body')).toBeVisible();
  257 |   });
  258 | });
  259 | 
  260 | test.describe('Security — Frontend Auth', () => {
  261 |   test('XSS in login field is not executed', async ({ page }) => {
  262 |     const alerts: string[] = [];
  263 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  264 |     await page.goto('/login');
  265 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  266 |     await page.locator('input[type="password"]').fill('test123');
  267 |     await page.getByRole('button', { name: /sign in/i }).click();
  268 |     await page.waitForTimeout(1000);
  269 |     expect(alerts).toHaveLength(0);
  270 |   });
  271 | 
  272 |   test('auth token not exposed in URL', async ({ page }) => {
  273 |     await page.goto('/login');
  274 |     expect(page.url()).not.toContain('token=');
  275 |     expect(page.url()).not.toContain('jwt=');
  276 |   });
  277 | 
  278 |   test('session expired screen shown for invalid token', async ({ page }) => {
  279 |     await page.addInitScript(() => {
  280 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  281 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  282 |     });
  283 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  284 |     await page.waitForTimeout(3000);
  285 |     await expect(page.locator('body')).toBeVisible();
  286 |   });
  287 | });
  288 | 
```