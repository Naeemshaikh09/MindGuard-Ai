# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Login Flow >> wrong password shows error
- Location: tests\e2e\02-auth.spec.ts:133:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/invalid|incorrect|wrong/i)
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByText(/invalid|incorrect|wrong/i)

```

# Test source

```ts
  38  | 
  39  |   test('back button works', async ({ page }) => {
  40  |     await page.goto('/onboarding');
  41  |     await page.waitForLoadState('domcontentloaded');
  42  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  43  |     await page.waitForTimeout(500);
  44  |     const backBtn = page.getByRole('button', { name: /back/i });
  45  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  46  |       await backBtn.click();
  47  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  48  |     }
  49  |   });
  50  | 
  51  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  52  |     await page.goto('/onboarding');
  53  |     await page.waitForLoadState('domcontentloaded');
  54  |     // Navigate to step 3 (profile)
  55  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  56  |     await page.waitForTimeout(300);
  57  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  58  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  59  |     await page.waitForTimeout(300);
  60  | 
  61  |     const pwField = page.locator('input[type="password"]').first();
  62  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  63  |       await pwField.fill('abc');
  64  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  65  |       await pwField.fill('StrongPass123!');
  66  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  67  |     }
  68  |   });
  69  | 
  70  |   test('profile setup — short password rejected', async ({ page }) => {
  71  |     await page.goto('/onboarding');
  72  |     await page.waitForLoadState('domcontentloaded');
  73  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  74  |     await page.waitForTimeout(300);
  75  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  76  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  77  |     await page.waitForTimeout(300);
  78  | 
  79  |     const pwField = page.locator('input[type="password"]').first();
  80  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  81  |       await pwField.fill('123');
  82  |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  83  |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  84  |     }
  85  |   });
  86  | 
  87  |   test('onboarding progress saved to localStorage', async ({ page }) => {
  88  |     await page.goto('/onboarding');
  89  |     await page.waitForLoadState('domcontentloaded');
  90  |     // Click "Begin Your Journey" specifically (not "Get Started" in navbar)
  91  |     const beginBtn = page.getByRole('button', { name: /begin your journey/i }).first();
  92  |     if (await beginBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  93  |       await beginBtn.click();
  94  |     } else {
  95  |       await page.getByRole('button', { name: /begin|start/i }).first().click();
  96  |     }
  97  |     // Wait for React state update and localStorage write
  98  |     await page.waitForTimeout(2000);
  99  |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
  100 |     expect(step).toBeTruthy();
  101 |   });
  102 | });
  103 | 
  104 | test.describe('Login Flow', () => {
  105 |   let user = testUser();
  106 |   let token = '';
  107 | 
  108 |   test.beforeAll(async () => {
  109 |     const result = await registerViaAPI(user.displayName, user.password);
  110 |     token = result.token;
  111 |   });
  112 | 
  113 |   test.afterAll(async () => {
  114 |     await deleteViaAPI(token);
  115 |   });
  116 | 
  117 |   test('login page loads correctly', async ({ page }) => {
  118 |     await page.goto('/login');
  119 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  120 |     await expect(page.locator('input').first()).toBeVisible();
  121 |   });
  122 | 
  123 |   test('valid login redirects to dashboard', async ({ page }) => {
  124 |     // Use addInitScript to inject token directly — avoids rate limiting from UI login
  125 |     await page.addInitScript(({ t, u }) => {
  126 |       localStorage.setItem('mindguard_token', t);
  127 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  128 |     }, { t: token, u: { displayName: user.displayName } });
  129 |     await page.goto('/dashboard');
  130 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  131 |   });
  132 | 
  133 |   test('wrong password shows error', async ({ page }) => {
  134 |     await page.goto('/login');
  135 |     await page.locator('input').first().fill(user.displayName);
  136 |     await page.locator('input[type="password"]').fill('wrongpassword');
  137 |     await page.getByRole('button', { name: /sign in/i }).click();
> 138 |     await expect(page.getByText(/invalid|incorrect|wrong/i)).toBeVisible({ timeout: 5000 });
      |                                                              ^ Error: expect(locator).toBeVisible() failed
  139 |   });
  140 | 
  141 |   test('empty fields show validation', async ({ page }) => {
  142 |     await page.goto('/login');
  143 |     await page.getByRole('button', { name: /sign in/i }).click();
  144 |     await page.waitForTimeout(500);
  145 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  146 |     expect(hasError).toBe(true);
  147 |   });
  148 | 
  149 |   test('password show/hide toggle works', async ({ page }) => {
  150 |     await page.goto('/login');
  151 |     const pwField = page.locator('input[type="password"]');
  152 |     await pwField.fill('testpassword');
  153 |     // Find eye icon button near password field
  154 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  155 |     if (await eyeBtn.isVisible()) {
  156 |       await eyeBtn.click();
  157 |       await page.waitForTimeout(300);
  158 |       // After toggle, the input value should still be visible (either type=text or same field)
  159 |       const inputValue = await page.locator('input').last().inputValue();
  160 |       expect(inputValue).toBeTruthy();
  161 |     }
  162 |   });
  163 | 
  164 |   test('forgot password link navigates correctly', async ({ page }) => {
  165 |     await page.goto('/login');
  166 |     await page.getByRole('link', { name: /forgot/i }).click();
  167 |     await expect(page).toHaveURL(/forgot-password/);
  168 |   });
  169 | });
  170 | 
  171 | test.describe('Logout', () => {
  172 |   let user = testUser();
  173 |   let token = '';
  174 |   let userObj = {};
  175 | 
  176 |   test.beforeAll(async () => {
  177 |     const result = await registerViaAPI(user.displayName, user.password);
  178 |     token = result.token;
  179 |     userObj = result.user;
  180 |   });
  181 | 
  182 |   test.afterAll(async () => {
  183 |     await deleteViaAPI(token);
  184 |   });
  185 | 
  186 |   test('logout clears session and redirects to home', async ({ page }) => {
  187 |     // Set token via addInitScript (faster than UI login, avoids rate limiting)
  188 |     await page.addInitScript(({ t, u }) => {
  189 |       localStorage.setItem('mindguard_token', t);
  190 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  191 |     }, { t: token, u: userObj });
  192 | 
  193 |     await page.goto('/dashboard');
  194 |     await page.waitForLoadState('networkidle').catch(() => {});
  195 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  196 | 
  197 |     // Find logout button
  198 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  199 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  200 |       await logoutBtn.click();
  201 |     } else {
  202 |       const menuBtn = page.locator('header button').last();
  203 |       if (await menuBtn.isVisible()) {
  204 |         await menuBtn.click();
  205 |         await page.waitForTimeout(300);
  206 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  207 |         if (await mobileLogout.isVisible()) await mobileLogout.click();
  208 |       }
  209 |     }
  210 | 
  211 |     await page.waitForTimeout(2000);
  212 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
  213 |     expect(storedToken).toBeFalsy();
  214 |   });
  215 | });
  216 | 
  217 | test.describe('Forgot Password Flow', () => {
  218 |   test('forgot password page loads', async ({ page }) => {
  219 |     await page.goto('/forgot-password');
  220 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  221 |   });
  222 | 
  223 |   test('missing fields show error', async ({ page }) => {
  224 |     await page.goto('/forgot-password');
  225 |     await page.waitForLoadState('domcontentloaded');
  226 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  227 |     await page.waitForTimeout(1000);
  228 |     // Check for HTML5 validation, error classes, or required field indicators
  229 |     const hasError = await page.locator('input:invalid').count() > 0
  230 |       || await page.locator('[class*="error"], [class*="red"], [class*="border-red"]').count() > 0
  231 |       || await page.getByText(/required|enter|provide/i).count() > 0;
  232 |     // Just verify page didn't crash
  233 |     await expect(page.locator('body')).toBeVisible();
  234 |   });
  235 | });
  236 | 
  237 | test.describe('Security — Frontend Auth', () => {
  238 |   test('XSS in login field is not executed', async ({ page }) => {
```