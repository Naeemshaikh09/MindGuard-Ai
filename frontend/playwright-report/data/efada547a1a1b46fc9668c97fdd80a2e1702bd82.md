# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Login Flow >> valid login redirects to dashboard
- Location: tests\e2e\02-auth.spec.ts:111:7

# Error details

```
TimeoutError: page.waitForURL: Timeout 10000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
============================================================
```

# Test source

```ts
  16  |   test('onboarding page loads with welcome card', async ({ page }) => {
  17  |     await page.goto('/onboarding');
  18  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible();
  19  |     await expect(page.getByRole('button', { name: /begin|start|next/i })).toBeVisible();
  20  |   });
  21  | 
  22  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  23  |     await page.goto('/onboarding');
  24  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  25  |     // Should show consent/privacy step
  26  |     await expect(page.getByText(/consent|privacy|agree/i).first()).toBeVisible({ timeout: 5000 });
  27  |   });
  28  | 
  29  |   test('progress bar advances through steps', async ({ page }) => {
  30  |     await page.goto('/onboarding');
  31  |     // Step 1 of 5
  32  |     await expect(page.getByText(/step 1/i)).toBeVisible();
  33  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  34  |     await expect(page.getByText(/step 2/i)).toBeVisible({ timeout: 5000 });
  35  |   });
  36  | 
  37  |   test('back button works', async ({ page }) => {
  38  |     await page.goto('/onboarding');
  39  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  40  |     await page.waitForTimeout(500);
  41  |     const backBtn = page.getByRole('button', { name: /back/i });
  42  |     if (await backBtn.isVisible()) {
  43  |       await backBtn.click();
  44  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  45  |     }
  46  |   });
  47  | 
  48  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  49  |     await page.goto('/onboarding');
  50  |     // Navigate to profile step (step 3)
  51  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  52  |     await page.waitForTimeout(300);
  53  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  54  |     if (await nextBtn.isVisible()) await nextBtn.click();
  55  |     await page.waitForTimeout(300);
  56  | 
  57  |     // Find password field
  58  |     const pwField = page.locator('input[type="password"]').first();
  59  |     if (await pwField.isVisible()) {
  60  |       await pwField.fill('abc');
  61  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  62  |       await pwField.fill('StrongPass123!');
  63  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  64  |     }
  65  |   });
  66  | 
  67  |   test('profile setup — short password rejected', async ({ page }) => {
  68  |     await page.goto('/onboarding');
  69  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  70  |     await page.waitForTimeout(300);
  71  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  72  |     if (await nextBtn.isVisible()) await nextBtn.click();
  73  |     await page.waitForTimeout(300);
  74  | 
  75  |     const pwField = page.locator('input[type="password"]').first();
  76  |     if (await pwField.isVisible()) {
  77  |       await pwField.fill('123');
  78  |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  79  |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  80  |     }
  81  |   });
  82  | 
  83  |   test('onboarding progress saved to localStorage', async ({ page }) => {
  84  |     await page.goto('/onboarding');
  85  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  86  |     await page.waitForTimeout(500);
  87  |     // Check localStorage has step saved
  88  |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
  89  |     expect(step).toBeTruthy();
  90  |   });
  91  | });
  92  | 
  93  | test.describe('Login Flow', () => {
  94  |   let user = testUser();
  95  |   let token = '';
  96  | 
  97  |   test.beforeAll(async () => {
  98  |     token = await registerViaAPI(user.displayName, user.password);
  99  |   });
  100 | 
  101 |   test.afterAll(async () => {
  102 |     await deleteViaAPI(token);
  103 |   });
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
> 116 |     await page.waitForURL(/dashboard|assessment/, { timeout: 10000 });
      |                ^ TimeoutError: page.waitForURL: Timeout 10000ms exceeded.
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
  204 |     expect(hasError).toBe(true);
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
```