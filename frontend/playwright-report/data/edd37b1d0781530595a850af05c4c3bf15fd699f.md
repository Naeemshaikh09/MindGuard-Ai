# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Logout >> logout clears session and redirects to home
- Location: tests\e2e\02-auth.spec.ts:205:7

# Error details

```
Error: expect(received).toBeFalsy()

Received: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5ZDE2ZTQwNzA5YWMwMDI3MWQwMmQ4ZSIsImlhdCI6MTc3NTMzMjkyOSwiZXhwIjoxNzc1OTM3NzI5fQ.vGysgs2T6wwkXe8hL2GPkrjGzgkK9UEJijo9px2hYKI"
```

# Test source

```ts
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
  206 |     await page.addInitScript(({ t, u }) => {
  207 |       localStorage.setItem('mindguard_token', t);
  208 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  209 |     }, { t: token, u: userObj });
  210 |     await page.goto('/dashboard');
  211 |     await page.waitForLoadState('networkidle').catch(() => {});
  212 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  213 | 
  214 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  215 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  216 |       await logoutBtn.click();
  217 |     } else {
  218 |       const menuBtn = page.locator('header button').last();
  219 |       if (await menuBtn.isVisible()) {
  220 |         await menuBtn.click();
  221 |         await page.waitForTimeout(300);
  222 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  223 |         if (await mobileLogout.isVisible()) await mobileLogout.click();
  224 |       }
  225 |     }
  226 |     await page.waitForTimeout(2000);
  227 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
> 228 |     expect(storedToken).toBeFalsy();
      |                         ^ Error: expect(received).toBeFalsy()
  229 |   });
  230 | });
  231 | 
  232 | test.describe('Forgot Password Flow', () => {
  233 |   test('forgot password page loads', async ({ page }) => {
  234 |     await page.goto('/forgot-password');
  235 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  236 |   });
  237 | 
  238 |   test('missing fields show error', async ({ page }) => {
  239 |     await page.goto('/forgot-password');
  240 |     await page.waitForLoadState('domcontentloaded');
  241 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  242 |     await page.waitForTimeout(1000);
  243 |     await expect(page.locator('body')).toBeVisible();
  244 |   });
  245 | });
  246 | 
  247 | test.describe('Security — Frontend Auth', () => {
  248 |   test('XSS in login field is not executed', async ({ page }) => {
  249 |     const alerts: string[] = [];
  250 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  251 |     await page.goto('/login');
  252 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  253 |     await page.locator('input[type="password"]').fill('test123');
  254 |     await page.getByRole('button', { name: /sign in/i }).click();
  255 |     await page.waitForTimeout(1000);
  256 |     expect(alerts).toHaveLength(0);
  257 |   });
  258 | 
  259 |   test('auth token not exposed in URL', async ({ page }) => {
  260 |     await page.goto('/login');
  261 |     expect(page.url()).not.toContain('token=');
  262 |     expect(page.url()).not.toContain('jwt=');
  263 |   });
  264 | 
  265 |   test('session expired screen shown for invalid token', async ({ page }) => {
  266 |     await page.addInitScript(() => {
  267 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImZha2VpZDEyMzQ1NiIsImlhdCI6MX0.invalid_sig');
  268 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fakeid123456', displayName: 'test' }));
  269 |     });
  270 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  271 |     await page.waitForTimeout(3000);
  272 |     await expect(page.locator('body')).toBeVisible();
  273 |   });
  274 | });
  275 | 
```