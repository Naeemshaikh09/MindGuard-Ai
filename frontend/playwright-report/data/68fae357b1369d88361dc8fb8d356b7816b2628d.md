# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Forgot Password Flow >> missing fields show error
- Location: tests\e2e\02-auth.spec.ts:204:7

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e4]:
      - link "MindGuard AI" [ref=e5] [cursor=pointer]:
        - /url: /
        - img [ref=e7]
        - generic [ref=e11]: MindGuard AI
      - navigation [ref=e12]:
        - link "Find Therapist" [ref=e13] [cursor=pointer]:
          - /url: /doctors
        - link "Pricing" [ref=e14] [cursor=pointer]:
          - /url: /pricing
        - link "For Orgs" [ref=e15] [cursor=pointer]:
          - /url: /for-institutions
        - link "For Doctors" [ref=e16] [cursor=pointer]:
          - /url: /for-doctors
        - link "Resources" [ref=e17] [cursor=pointer]:
          - /url: /resources
      - generic [ref=e18]:
        - combobox [ref=e19] [cursor=pointer]:
          - option "EN" [selected]
          - option "हि"
          - option "म"
        - button "Switch to dark mode" [ref=e20]:
          - img [ref=e21]
        - generic [ref=e23]:
          - link "Doctor Login" [ref=e24] [cursor=pointer]:
            - /url: /doctor-login
            - button "Doctor Login" [ref=e25]
          - link "Sign In" [ref=e26] [cursor=pointer]:
            - /url: /login
            - button "Sign In" [ref=e27]
          - link "Get Started" [ref=e28] [cursor=pointer]:
            - /url: /onboarding
            - button "Get Started" [ref=e29]
    - generic [ref=e32]:
      - link "Back to login" [ref=e33] [cursor=pointer]:
        - /url: /login
        - img [ref=e34]
        - text: Back to login
      - generic [ref=e36]:
        - heading "Reset password" [level=1] [ref=e37]
        - paragraph [ref=e38]: Enter your display name and email to receive an OTP.
        - generic [ref=e39]:
          - generic [ref=e40]:
            - generic [ref=e41]: Display name
            - textbox "your_anonymous_name" [active] [ref=e42]
          - generic [ref=e43]:
            - generic [ref=e44]: Email address
            - textbox "you@example.com" [ref=e45]
          - button "Send OTP" [ref=e46]:
            - text: Send OTP
            - img
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e52] [cursor=pointer]:
    - img [ref=e53]
  - alert [ref=e56]
```

# Test source

```ts
  109 |   test('login page loads correctly', async ({ page }) => {
  110 |     await page.goto('/login');
  111 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  112 |     await expect(page.locator('input').first()).toBeVisible();
  113 |   });
  114 | 
  115 |   test('valid login redirects to dashboard', async ({ page }) => {
  116 |     await page.goto('/login');
  117 |     await page.locator('input').first().fill(user.displayName);
  118 |     await page.locator('input[type="password"]').fill(user.password);
  119 |     await page.getByRole('button', { name: /sign in/i }).click();
  120 |     await page.waitForURL(/dashboard|assessment/, { timeout: 15000 });
  121 |     expect(page.url()).toMatch(/dashboard|assessment/);
  122 |   });
  123 | 
  124 |   test('wrong password shows error', async ({ page }) => {
  125 |     await page.goto('/login');
  126 |     await page.locator('input').first().fill(user.displayName);
  127 |     await page.locator('input[type="password"]').fill('wrongpassword');
  128 |     await page.getByRole('button', { name: /sign in/i }).click();
  129 |     await expect(page.getByText(/invalid|incorrect|wrong/i)).toBeVisible({ timeout: 5000 });
  130 |   });
  131 | 
  132 |   test('empty fields show validation', async ({ page }) => {
  133 |     await page.goto('/login');
  134 |     await page.getByRole('button', { name: /sign in/i }).click();
  135 |     await page.waitForTimeout(500);
  136 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  137 |     expect(hasError).toBe(true);
  138 |   });
  139 | 
  140 |   test('password show/hide toggle works', async ({ page }) => {
  141 |     await page.goto('/login');
  142 |     const pwField = page.locator('input[type="password"]');
  143 |     await pwField.fill('testpassword');
  144 |     // Find eye icon button near password field
  145 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  146 |     if (await eyeBtn.isVisible()) {
  147 |       await eyeBtn.click();
  148 |       // Password field should now be type="text"
  149 |       const textField = page.locator('input[type="text"]').last();
  150 |       await expect(textField).toBeVisible({ timeout: 2000 });
  151 |     }
  152 |   });
  153 | 
  154 |   test('forgot password link navigates correctly', async ({ page }) => {
  155 |     await page.goto('/login');
  156 |     await page.getByRole('link', { name: /forgot/i }).click();
  157 |     await expect(page).toHaveURL(/forgot-password/);
  158 |   });
  159 | });
  160 | 
  161 | test.describe('Logout', () => {
  162 |   let user = testUser();
  163 |   let token = '';
  164 | 
  165 |   test.beforeAll(async () => {
  166 |     const result = await registerViaAPI(user.displayName, user.password);
  167 |     token = result.token;
  168 |   });
  169 | 
  170 |   test.afterAll(async () => {
  171 |     await deleteViaAPI(token);
  172 |   });
  173 | 
  174 |   test('logout clears session and redirects to home', async ({ page }) => {
  175 |     await page.goto('/login');
  176 |     await page.locator('input').first().fill(user.displayName);
  177 |     await page.locator('input[type="password"]').fill(user.password);
  178 |     await page.getByRole('button', { name: /sign in/i }).click();
  179 |     await page.waitForURL(/dashboard|assessment/, { timeout: 15000 });
  180 | 
  181 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  182 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  183 |       await logoutBtn.click();
  184 |     } else {
  185 |       // Mobile — open menu first
  186 |       const menuBtn = page.locator('header button').last();
  187 |       await menuBtn.click();
  188 |       await page.waitForTimeout(300);
  189 |       await page.getByRole('button', { name: /logout/i }).click();
  190 |     }
  191 | 
  192 |     await page.waitForURL('/', { timeout: 8000 }).catch(() => {});
  193 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
  194 |     expect(storedToken).toBeFalsy();
  195 |   });
  196 | });
  197 | 
  198 | test.describe('Forgot Password Flow', () => {
  199 |   test('forgot password page loads', async ({ page }) => {
  200 |     await page.goto('/forgot-password');
  201 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  202 |   });
  203 | 
  204 |   test('missing fields show error', async ({ page }) => {
  205 |     await page.goto('/forgot-password');
  206 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  207 |     await page.waitForTimeout(1000);
  208 |     const hasError = await page.locator('[class*="error"], [class*="red"], [class*="border-red"]').count() > 0;
> 209 |     expect(hasError).toBe(true);
      |                      ^ Error: expect(received).toBe(expected) // Object.is equality
  210 |   });
  211 | });
  212 | 
  213 | test.describe('Security — Frontend Auth', () => {
  214 |   test('XSS in login field is not executed', async ({ page }) => {
  215 |     const alerts: string[] = [];
  216 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  217 |     await page.goto('/login');
  218 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  219 |     await page.locator('input[type="password"]').fill('test123');
  220 |     await page.getByRole('button', { name: /sign in/i }).click();
  221 |     await page.waitForTimeout(1000);
  222 |     expect(alerts).toHaveLength(0);
  223 |   });
  224 | 
  225 |   test('auth token not exposed in URL', async ({ page }) => {
  226 |     await page.goto('/login');
  227 |     expect(page.url()).not.toContain('token=');
  228 |     expect(page.url()).not.toContain('jwt=');
  229 |   });
  230 | 
  231 |   test('session expired screen shown for invalid token', async ({ page }) => {
  232 |     await page.addInitScript(() => {
  233 |       localStorage.setItem('mindguard_token', 'invalid.expired.token');
  234 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fake', displayName: 'test' }));
  235 |     });
  236 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  237 |     await page.waitForURL(/login/, { timeout: 10000 }).catch(() => {});
  238 |     expect(page.url()).toContain('/login');
  239 |   });
  240 | });
  241 | 
```