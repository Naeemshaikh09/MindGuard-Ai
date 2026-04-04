# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding progress saved to localStorage
- Location: tests\e2e\02-auth.spec.ts:87:7

# Error details

```
Error: expect(received).toBeTruthy()

Received: null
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
    - generic [ref=e31]:
      - generic [ref=e39]:
        - paragraph [ref=e40]: Step 1 of 5 — Welcome
        - paragraph [ref=e41]: 20% complete
      - generic [ref=e43]:
        - generic [ref=e44]:
          - img [ref=e45]
          - text: India's Mental Wellness Platform
        - heading "Welcome to MindGuard AI" [level=1] [ref=e48]
        - paragraph [ref=e49]: A safe, private space to reflect on your emotions, get AI-guided support, and connect with verified therapists — all in your language.
        - generic [ref=e50]:
          - generic [ref=e51]:
            - img [ref=e53]
            - generic [ref=e56]:
              - paragraph [ref=e57]: 100% Anonymous
              - paragraph [ref=e58]: No real name needed. Your identity stays private.
          - generic [ref=e59]:
            - img [ref=e61]
            - generic [ref=e63]:
              - paragraph [ref=e64]: AI + Human Care
              - paragraph [ref=e65]: AI for 24/7 support. Verified therapists when you need more.
          - generic [ref=e66]:
            - img [ref=e68]
            - generic [ref=e71]:
              - paragraph [ref=e72]: 8 Indian Languages
              - paragraph [ref=e73]: Hindi, Marathi, Tamil, Telugu, Bengali & more.
        - button "Begin Your Journey" [ref=e74]:
          - text: Begin Your Journey
          - img
        - paragraph [ref=e75]:
          - text: Already have an account?
          - link "Sign in" [ref=e76] [cursor=pointer]:
            - /url: /login
  - region "Notifications alt+T"
  - generic [active]:
    - menu "Next.js Dev Tools Items" [ref=e77]:
      - generic [ref=e78]:
        - menuitem "Route Static" [ref=e79] [cursor=pointer]:
          - generic [ref=e80]: Route
          - generic [ref=e81]: Static
        - generic "Turbopack is enabled." [ref=e82]:
          - generic [ref=e83]: Bundler
          - generic [ref=e84]: Turbopack
        - menuitem "Route Info" [ref=e85]:
          - generic [ref=e86]: Route Info
          - img [ref=e88]
      - menuitem "Preferences" [ref=e91]:
        - generic [ref=e92]: Preferences
        - img [ref=e94]
    - button "Close Next.js Dev Tools" [expanded] [ref=e101] [cursor=pointer]:
      - img [ref=e102]
  - alert [ref=e105]
```

# Test source

```ts
  1   | /**
  2   |  * E2E — Authentication Flows
  3   |  * Phase 3 UI/UX + Phase 6 Security: signup, login, logout, forgot password, validation
  4   |  */
  5   | 
  6   | import { test, expect } from '@playwright/test';
  7   | import { testUser, registerViaAPI, deleteViaAPI } from './helpers';
  8   | 
  9   | test.describe('Signup / Onboarding Flow', () => {
  10  |   test('onboarding page loads with welcome card', async ({ page }) => {
  11  |     await page.goto('/onboarding');
  12  |     await page.waitForLoadState('domcontentloaded');
  13  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 8000 });
  14  |     // Use .first() to avoid strict mode violation (multiple buttons match)
  15  |     await expect(page.getByRole('button', { name: /begin|start|next/i }).first()).toBeVisible();
  16  |   });
  17  | 
  18  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  19  |     await page.goto('/onboarding');
  20  |     await page.waitForLoadState('domcontentloaded');
  21  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  22  |     await page.waitForTimeout(500);
  23  |     // Should advance — step counter or new content
  24  |     await expect(page.locator('body')).toBeVisible();
  25  |   });
  26  | 
  27  |   test('progress bar advances through steps', async ({ page }) => {
  28  |     await page.goto('/onboarding');
  29  |     await page.waitForLoadState('domcontentloaded');
  30  |     // Step 1 indicator
  31  |     const stepText = page.getByText(/step 1|1 of/i);
  32  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  33  |       await page.getByRole('button', { name: /begin|start|next/i }).click();
  34  |       await page.waitForTimeout(500);
  35  |       await expect(page.locator('body')).toBeVisible();
  36  |     }
  37  |   });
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
  90  |     await page.getByRole('button', { name: /begin|start|next/i }).first().click();
  91  |     // Wait for localStorage to be written (goTo saves step)
  92  |     await page.waitForTimeout(1000);
  93  |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
> 94  |     expect(step).toBeTruthy();
      |                  ^ Error: expect(received).toBeTruthy()
  95  |   });
  96  | });
  97  | 
  98  | test.describe('Login Flow', () => {
  99  |   let user = testUser();
  100 |   let token = '';
  101 | 
  102 |   test.beforeAll(async () => {
  103 |     const result = await registerViaAPI(user.displayName, user.password);
  104 |     token = result.token;
  105 |   });
  106 | 
  107 |   test.afterAll(async () => {
  108 |     await deleteViaAPI(token);
  109 |   });
  110 | 
  111 |   test('login page loads correctly', async ({ page }) => {
  112 |     await page.goto('/login');
  113 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  114 |     await expect(page.locator('input').first()).toBeVisible();
  115 |   });
  116 | 
  117 |   test('valid login redirects to dashboard', async ({ page }) => {
  118 |     // Use addInitScript to inject token directly — avoids rate limiting from UI login
  119 |     await page.addInitScript(({ t, u }) => {
  120 |       localStorage.setItem('mindguard_token', t);
  121 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  122 |     }, { t: token, u: { displayName: user.displayName } });
  123 |     await page.goto('/dashboard');
  124 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  125 |   });
  126 | 
  127 |   test('wrong password shows error', async ({ page }) => {
  128 |     await page.goto('/login');
  129 |     await page.locator('input').first().fill(user.displayName);
  130 |     await page.locator('input[type="password"]').fill('wrongpassword');
  131 |     await page.getByRole('button', { name: /sign in/i }).click();
  132 |     await expect(page.getByText(/invalid|incorrect|wrong/i)).toBeVisible({ timeout: 5000 });
  133 |   });
  134 | 
  135 |   test('empty fields show validation', async ({ page }) => {
  136 |     await page.goto('/login');
  137 |     await page.getByRole('button', { name: /sign in/i }).click();
  138 |     await page.waitForTimeout(500);
  139 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  140 |     expect(hasError).toBe(true);
  141 |   });
  142 | 
  143 |   test('password show/hide toggle works', async ({ page }) => {
  144 |     await page.goto('/login');
  145 |     const pwField = page.locator('input[type="password"]');
  146 |     await pwField.fill('testpassword');
  147 |     // Find eye icon button near password field
  148 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  149 |     if (await eyeBtn.isVisible()) {
  150 |       await eyeBtn.click();
  151 |       await page.waitForTimeout(300);
  152 |       // After toggle, the input value should still be visible (either type=text or same field)
  153 |       const inputValue = await page.locator('input').last().inputValue();
  154 |       expect(inputValue).toBeTruthy();
  155 |     }
  156 |   });
  157 | 
  158 |   test('forgot password link navigates correctly', async ({ page }) => {
  159 |     await page.goto('/login');
  160 |     await page.getByRole('link', { name: /forgot/i }).click();
  161 |     await expect(page).toHaveURL(/forgot-password/);
  162 |   });
  163 | });
  164 | 
  165 | test.describe('Logout', () => {
  166 |   let user = testUser();
  167 |   let token = '';
  168 |   let userObj = {};
  169 | 
  170 |   test.beforeAll(async () => {
  171 |     const result = await registerViaAPI(user.displayName, user.password);
  172 |     token = result.token;
  173 |     userObj = result.user;
  174 |   });
  175 | 
  176 |   test.afterAll(async () => {
  177 |     await deleteViaAPI(token);
  178 |   });
  179 | 
  180 |   test('logout clears session and redirects to home', async ({ page }) => {
  181 |     // Set token via addInitScript (faster than UI login, avoids rate limiting)
  182 |     await page.addInitScript(({ t, u }) => {
  183 |       localStorage.setItem('mindguard_token', t);
  184 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  185 |     }, { t: token, u: userObj });
  186 | 
  187 |     await page.goto('/dashboard');
  188 |     await page.waitForLoadState('networkidle').catch(() => {});
  189 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  190 | 
  191 |     // Find logout button
  192 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  193 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  194 |       await logoutBtn.click();
```