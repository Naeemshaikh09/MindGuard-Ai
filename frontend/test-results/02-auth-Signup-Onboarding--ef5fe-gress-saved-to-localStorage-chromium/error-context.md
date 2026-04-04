# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding progress saved to localStorage
- Location: tests\e2e\02-auth.spec.ts:86:7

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
  14  |     await expect(page.getByRole('button', { name: /begin|start|next/i })).toBeVisible();
  15  |   });
  16  | 
  17  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  18  |     await page.goto('/onboarding');
  19  |     await page.waitForLoadState('domcontentloaded');
  20  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  21  |     await page.waitForTimeout(500);
  22  |     // Should advance — step counter or new content
  23  |     await expect(page.locator('body')).toBeVisible();
  24  |   });
  25  | 
  26  |   test('progress bar advances through steps', async ({ page }) => {
  27  |     await page.goto('/onboarding');
  28  |     await page.waitForLoadState('domcontentloaded');
  29  |     // Step 1 indicator
  30  |     const stepText = page.getByText(/step 1|1 of/i);
  31  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  32  |       await page.getByRole('button', { name: /begin|start|next/i }).click();
  33  |       await page.waitForTimeout(500);
  34  |       await expect(page.locator('body')).toBeVisible();
  35  |     }
  36  |   });
  37  | 
  38  |   test('back button works', async ({ page }) => {
  39  |     await page.goto('/onboarding');
  40  |     await page.waitForLoadState('domcontentloaded');
  41  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  42  |     await page.waitForTimeout(500);
  43  |     const backBtn = page.getByRole('button', { name: /back/i });
  44  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  45  |       await backBtn.click();
  46  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  47  |     }
  48  |   });
  49  | 
  50  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  51  |     await page.goto('/onboarding');
  52  |     await page.waitForLoadState('domcontentloaded');
  53  |     // Navigate to step 3 (profile)
  54  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  55  |     await page.waitForTimeout(300);
  56  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  57  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  58  |     await page.waitForTimeout(300);
  59  | 
  60  |     const pwField = page.locator('input[type="password"]').first();
  61  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  62  |       await pwField.fill('abc');
  63  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  64  |       await pwField.fill('StrongPass123!');
  65  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  66  |     }
  67  |   });
  68  | 
  69  |   test('profile setup — short password rejected', async ({ page }) => {
  70  |     await page.goto('/onboarding');
  71  |     await page.waitForLoadState('domcontentloaded');
  72  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  73  |     await page.waitForTimeout(300);
  74  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  75  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  76  |     await page.waitForTimeout(300);
  77  | 
  78  |     const pwField = page.locator('input[type="password"]').first();
  79  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  80  |       await pwField.fill('123');
  81  |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  82  |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  83  |     }
  84  |   });
  85  | 
  86  |   test('onboarding progress saved to localStorage', async ({ page }) => {
  87  |     await page.goto('/onboarding');
  88  |     await page.waitForLoadState('domcontentloaded');
  89  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  90  |     await page.waitForTimeout(500);
  91  |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
> 92  |     expect(step).toBeTruthy();
      |                  ^ Error: expect(received).toBeTruthy()
  93  |   });
  94  | });
  95  | 
  96  | test.describe('Login Flow', () => {
  97  |   let user = testUser();
  98  |   let token = '';
  99  | 
  100 |   test.beforeAll(async () => {
  101 |     const result = await registerViaAPI(user.displayName, user.password);
  102 |     token = result.token;
  103 |   });
  104 | 
  105 |   test.afterAll(async () => {
  106 |     await deleteViaAPI(token);
  107 |   });
  108 | 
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
```