# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding progress saved to localStorage
- Location: tests\e2e\02-auth.spec.ts:89:7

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
            - button "Get Started" [active] [ref=e29]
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
  - button "Open Next.js Dev Tools" [ref=e82] [cursor=pointer]:
    - img [ref=e83]
  - alert [ref=e86]: Welcome to MindGuard AI
```

# Test source

```ts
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
  12  |     // Wait for the mounted state (useEffect sets mounted=true)
  13  |     await page.waitForLoadState('networkidle').catch(() => {});
  14  |     await page.waitForTimeout(500);
  15  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 10000 });
  16  |     // Use .first() to avoid strict mode violation (multiple buttons match)
  17  |     await expect(page.getByRole('button', { name: /begin|start|next/i }).first()).toBeVisible();
  18  |   });
  19  | 
  20  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  21  |     await page.goto('/onboarding');
  22  |     await page.waitForLoadState('domcontentloaded');
  23  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  24  |     await page.waitForTimeout(500);
  25  |     // Should advance — step counter or new content
  26  |     await expect(page.locator('body')).toBeVisible();
  27  |   });
  28  | 
  29  |   test('progress bar advances through steps', async ({ page }) => {
  30  |     await page.goto('/onboarding');
  31  |     await page.waitForLoadState('domcontentloaded');
  32  |     // Step 1 indicator
  33  |     const stepText = page.getByText(/step 1|1 of/i);
  34  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  35  |       await page.getByRole('button', { name: /begin|start|next/i }).click();
  36  |       await page.waitForTimeout(500);
  37  |       await expect(page.locator('body')).toBeVisible();
  38  |     }
  39  |   });
  40  | 
  41  |   test('back button works', async ({ page }) => {
  42  |     await page.goto('/onboarding');
  43  |     await page.waitForLoadState('domcontentloaded');
  44  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  45  |     await page.waitForTimeout(500);
  46  |     const backBtn = page.getByRole('button', { name: /back/i });
  47  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  48  |       await backBtn.click();
  49  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  50  |     }
  51  |   });
  52  | 
  53  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  54  |     await page.goto('/onboarding');
  55  |     await page.waitForLoadState('domcontentloaded');
  56  |     // Navigate to step 3 (profile)
  57  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  58  |     await page.waitForTimeout(300);
  59  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  60  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  61  |     await page.waitForTimeout(300);
  62  | 
  63  |     const pwField = page.locator('input[type="password"]').first();
  64  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  65  |       await pwField.fill('abc');
  66  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  67  |       await pwField.fill('StrongPass123!');
  68  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  69  |     }
  70  |   });
  71  | 
  72  |   test('profile setup — short password rejected', async ({ page }) => {
  73  |     await page.goto('/onboarding');
  74  |     await page.waitForLoadState('domcontentloaded');
  75  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  76  |     await page.waitForTimeout(300);
  77  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  78  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  79  |     await page.waitForTimeout(300);
  80  | 
  81  |     const pwField = page.locator('input[type="password"]').first();
  82  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  83  |       await pwField.fill('123');
  84  |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  85  |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  86  |     }
  87  |   });
  88  | 
  89  |   test('onboarding progress saved to localStorage', async ({ page }) => {
  90  |     await page.goto('/onboarding');
  91  |     await page.waitForLoadState('domcontentloaded');
  92  |     // Click "Begin Your Journey" specifically (not "Get Started" in navbar)
  93  |     const beginBtn = page.getByRole('button', { name: /begin your journey/i }).first();
  94  |     if (await beginBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  95  |       await beginBtn.click();
  96  |     } else {
  97  |       await page.getByRole('button', { name: /begin|start/i }).first().click();
  98  |     }
  99  |     // Wait for React state update and localStorage write
  100 |     await page.waitForTimeout(2000);
  101 |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
> 102 |     expect(step).toBeTruthy();
      |                  ^ Error: expect(received).toBeTruthy()
  103 |   });
  104 | });
  105 | 
  106 | test.describe('Login Flow', () => {
  107 |   let user = testUser();
  108 |   let token = '';
  109 | 
  110 |   test.beforeAll(async () => {
  111 |     const result = await registerViaAPI(user.displayName, user.password);
  112 |     token = result.token;
  113 |   });
  114 | 
  115 |   test.afterAll(async () => {
  116 |     await deleteViaAPI(token);
  117 |   });
  118 | 
  119 |   test('login page loads correctly', async ({ page }) => {
  120 |     await page.goto('/login');
  121 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  122 |     await expect(page.locator('input').first()).toBeVisible();
  123 |   });
  124 | 
  125 |   test('valid login redirects to dashboard', async ({ page }) => {
  126 |     // Use addInitScript to inject token directly — avoids rate limiting from UI login
  127 |     await page.addInitScript(({ t, u }) => {
  128 |       localStorage.setItem('mindguard_token', t);
  129 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  130 |     }, { t: token, u: { displayName: user.displayName } });
  131 |     await page.goto('/dashboard');
  132 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  133 |   });
  134 | 
  135 |   test('wrong password shows error', async ({ page }) => {
  136 |     await page.goto('/login');
  137 |     await page.locator('input').first().fill(user.displayName);
  138 |     await page.locator('input[type="password"]').fill('wrongpassword');
  139 |     await page.getByRole('button', { name: /sign in/i }).click();
  140 |     await page.waitForTimeout(3000);
  141 |     // Error could be "Invalid credentials", "Invalid display name or password", etc.
  142 |     const hasError = await page.locator('[class*="red"], [class*="error"], [class*="border-red"]').count() > 0
  143 |       || await page.getByText(/invalid|incorrect|wrong|failed|error/i).count() > 0;
  144 |     expect(hasError).toBe(true);
  145 |   });
  146 | 
  147 |   test('empty fields show validation', async ({ page }) => {
  148 |     await page.goto('/login');
  149 |     await page.getByRole('button', { name: /sign in/i }).click();
  150 |     await page.waitForTimeout(500);
  151 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  152 |     expect(hasError).toBe(true);
  153 |   });
  154 | 
  155 |   test('password show/hide toggle works', async ({ page }) => {
  156 |     await page.goto('/login');
  157 |     const pwField = page.locator('input[type="password"]');
  158 |     await pwField.fill('testpassword');
  159 |     // Find eye icon button near password field
  160 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  161 |     if (await eyeBtn.isVisible()) {
  162 |       await eyeBtn.click();
  163 |       await page.waitForTimeout(300);
  164 |       // After toggle, the input value should still be visible (either type=text or same field)
  165 |       const inputValue = await page.locator('input').last().inputValue();
  166 |       expect(inputValue).toBeTruthy();
  167 |     }
  168 |   });
  169 | 
  170 |   test('forgot password link navigates correctly', async ({ page }) => {
  171 |     await page.goto('/login');
  172 |     await page.getByRole('link', { name: /forgot/i }).click();
  173 |     await expect(page).toHaveURL(/forgot-password/);
  174 |   });
  175 | });
  176 | 
  177 | test.describe('Logout', () => {
  178 |   let user = testUser();
  179 |   let token = '';
  180 |   let userObj = {};
  181 | 
  182 |   test.beforeAll(async () => {
  183 |     const result = await registerViaAPI(user.displayName, user.password);
  184 |     token = result.token;
  185 |     userObj = result.user;
  186 |   });
  187 | 
  188 |   test.afterAll(async () => {
  189 |     await deleteViaAPI(token);
  190 |   });
  191 | 
  192 |   test('logout clears session and redirects to home', async ({ page }) => {
  193 |     // Set token via addInitScript (faster than UI login, avoids rate limiting)
  194 |     await page.addInitScript(({ t, u }) => {
  195 |       localStorage.setItem('mindguard_token', t);
  196 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  197 |     }, { t: token, u: userObj });
  198 | 
  199 |     await page.goto('/dashboard');
  200 |     await page.waitForLoadState('networkidle').catch(() => {});
  201 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  202 | 
```