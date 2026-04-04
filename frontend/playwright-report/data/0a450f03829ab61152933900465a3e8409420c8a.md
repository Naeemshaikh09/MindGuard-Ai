# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Forgot Password Flow >> missing fields show error
- Location: tests\e2e\02-auth.spec.ts:198:7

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
    - generic [ref=e26]:
      - link "Back to login" [ref=e27] [cursor=pointer]:
        - /url: /login
        - img [ref=e28]
        - text: Back to login
      - generic [ref=e30]:
        - heading "Reset password" [level=1] [ref=e31]
        - paragraph [ref=e32]: Enter your display name and email to receive an OTP.
        - generic [ref=e33]:
          - generic [ref=e34]:
            - generic [ref=e35]: Display name
            - textbox "your_anonymous_name" [active] [ref=e36]
          - generic [ref=e37]:
            - generic [ref=e38]: Email address
            - textbox "you@example.com" [ref=e39]
          - button "Send OTP" [ref=e40]:
            - text: Send OTP
            - img
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e46] [cursor=pointer]:
    - img [ref=e47]
```

# Test source

```ts
  104 | 
  105 |   test('login page loads correctly', async ({ page }) => {
  106 |     await page.goto('/login');
  107 |     await expect(page.getByText(/welcome back/i)).toBeVisible();
  108 |     await expect(page.locator('input').first()).toBeVisible();
  109 |   });
  110 | 
  111 |   test('valid login redirects to dashboard', async ({ page }) => {
  112 |     await page.goto('/login');
  113 |     await page.locator('input').first().fill(user.displayName);
  114 |     await page.locator('input[type="password"]').fill(user.password);
  115 |     await page.getByRole('button', { name: /sign in/i }).click();
  116 |     await page.waitForURL(/dashboard|assessment/, { timeout: 10000 });
  117 |     expect(page.url()).toMatch(/dashboard|assessment/);
  118 |   });
  119 | 
  120 |   test('wrong password shows error', async ({ page }) => {
  121 |     await page.goto('/login');
  122 |     await page.locator('input').first().fill(user.displayName);
  123 |     await page.locator('input[type="password"]').fill('wrongpassword');
  124 |     await page.getByRole('button', { name: /sign in/i }).click();
  125 |     await expect(page.getByText(/invalid|incorrect|wrong/i)).toBeVisible({ timeout: 5000 });
  126 |   });
  127 | 
  128 |   test('empty fields show validation', async ({ page }) => {
  129 |     await page.goto('/login');
  130 |     await page.getByRole('button', { name: /sign in/i }).click();
  131 |     // HTML5 validation or custom error
  132 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  133 |     expect(hasError).toBe(true);
  134 |   });
  135 | 
  136 |   test('password show/hide toggle works', async ({ page }) => {
  137 |     await page.goto('/login');
  138 |     const pwField = page.locator('input[type="password"]');
  139 |     await pwField.fill('testpassword');
  140 |     // Click eye icon
  141 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  142 |     await eyeBtn.click();
  143 |     await expect(page.locator('input[type="text"]').last()).toBeVisible({ timeout: 2000 });
  144 |   });
  145 | 
  146 |   test('forgot password link navigates correctly', async ({ page }) => {
  147 |     await page.goto('/login');
  148 |     await page.getByRole('link', { name: /forgot/i }).click();
  149 |     await expect(page).toHaveURL(/forgot-password/);
  150 |   });
  151 | });
  152 | 
  153 | test.describe('Logout', () => {
  154 |   let user = testUser();
  155 |   let token = '';
  156 | 
  157 |   test.beforeAll(async () => {
  158 |     token = await registerViaAPI(user.displayName, user.password);
  159 |   });
  160 | 
  161 |   test.afterAll(async () => {
  162 |     await deleteViaAPI(token);
  163 |   });
  164 | 
  165 |   test('logout clears session and redirects to home', async ({ page }) => {
  166 |     // Login first
  167 |     await page.goto('/login');
  168 |     await page.locator('input').first().fill(user.displayName);
  169 |     await page.locator('input[type="password"]').fill(user.password);
  170 |     await page.getByRole('button', { name: /sign in/i }).click();
  171 |     await page.waitForURL(/dashboard|assessment/, { timeout: 10000 });
  172 | 
  173 |     // Logout
  174 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  175 |     if (await logoutBtn.isVisible()) {
  176 |       await logoutBtn.click();
  177 |     } else {
  178 |       // Mobile — open menu first
  179 |       await page.locator('button').filter({ has: page.locator('svg') }).last().click();
  180 |       await page.getByRole('button', { name: /logout/i }).click();
  181 |     }
  182 | 
  183 |     await page.waitForURL('/', { timeout: 8000 });
  184 |     expect(page.url()).toMatch(/localhost:3000\/?$/);
  185 | 
  186 |     // Token should be cleared
  187 |     const storedToken = await page.evaluate(() => localStorage.getItem('mg_token'));
  188 |     expect(storedToken).toBeFalsy();
  189 |   });
  190 | });
  191 | 
  192 | test.describe('Forgot Password Flow', () => {
  193 |   test('forgot password page loads', async ({ page }) => {
  194 |     await page.goto('/forgot-password');
  195 |     await expect(page.locator('input').first()).toBeVisible();
  196 |   });
  197 | 
  198 |   test('missing fields show error', async ({ page }) => {
  199 |     await page.goto('/forgot-password');
  200 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  201 |     // Should show some validation
  202 |     await page.waitForTimeout(1000);
  203 |     const hasError = await page.locator('[class*="error"], [class*="red"], [class*="border-red"]').count() > 0;
> 204 |     expect(hasError).toBe(true);
      |                      ^ Error: expect(received).toBe(expected) // Object.is equality
  205 |   });
  206 | });
  207 | 
  208 | test.describe('Security — Frontend Auth', () => {
  209 |   test('XSS in login field is not executed', async ({ page }) => {
  210 |     const alerts: string[] = [];
  211 |     page.on('dialog', dialog => {
  212 |       alerts.push(dialog.message());
  213 |       dialog.dismiss();
  214 |     });
  215 | 
  216 |     await page.goto('/login');
  217 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  218 |     await page.locator('input[type="password"]').fill('test123');
  219 |     await page.getByRole('button', { name: /sign in/i }).click();
  220 |     await page.waitForTimeout(1000);
  221 |     expect(alerts).toHaveLength(0); // No alert dialogs
  222 |   });
  223 | 
  224 |   test('auth token not exposed in URL', async ({ page }) => {
  225 |     await page.goto('/login');
  226 |     // URL should never contain token
  227 |     expect(page.url()).not.toContain('token=');
  228 |     expect(page.url()).not.toContain('jwt=');
  229 |   });
  230 | 
  231 |   test('session expired screen shown for invalid token', async ({ page }) => {
  232 |     // Set an invalid token
  233 |     await page.addInitScript(() => {
  234 |       localStorage.setItem('mg_token', 'invalid.expired.token');
  235 |       localStorage.setItem('mg_user', JSON.stringify({ id: 'fake', displayName: 'test' }));
  236 |     });
  237 |     await page.goto('/dashboard');
  238 |     // Should redirect to login
  239 |     await page.waitForURL(/login/, { timeout: 8000 }).catch(() => {});
  240 |     expect(page.url()).toContain('/login');
  241 |   });
  242 | });
  243 | 
```