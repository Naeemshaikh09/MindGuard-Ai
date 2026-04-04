# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> profile setup — short password rejected
- Location: tests\e2e\02-auth.spec.ts:72:7

# Error details

```
Error: locator.click: Error: strict mode violation: getByRole('button', { name: /begin|start|next/i }) resolved to 3 elements:
    1) <button data-size="sm" data-slot="button" data-variant="default" class="group/button inline-flex shrink-0 items-center justify-center border-transparent bg-clip-padding font-medium whitespace-nowrap outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destruc…>Get Started</button> aka getByRole('button', { name: 'Get Started' })
    2) <button data-slot="button" data-size="default" data-variant="default" class="group/button inline-flex shrink-0 items-center justify-center border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-in…>…</button> aka getByRole('button', { name: 'Begin Your Journey' })
    3) <button id="next-logo" aria-haspopup="menu" data-next-mark="true" aria-expanded="false" aria-label="Open Next.js Dev Tools" data-nextjs-dev-tools-button="true" aria-controls="nextjs-dev-tools-menu">…</button> aka getByRole('button', { name: 'Open Next.js Dev Tools' })

Call log:
  - waiting for getByRole('button', { name: /begin|start|next/i })

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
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
  - button "Open Next.js Dev Tools" [ref=e82] [cursor=pointer]:
    - img [ref=e83]
  - alert [ref=e86]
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
> 75  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
      |                                                                   ^ Error: locator.click: Error: strict mode violation: getByRole('button', { name: /begin|start|next/i }) resolved to 3 elements:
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
  91  |     await page.waitForLoadState('networkidle').catch(() => {});
  92  |     await page.waitForTimeout(500);
  93  |     // Find the WelcomeCard "Begin Your Journey" button specifically
  94  |     // It's inside the card, not the navbar "Get Started"
  95  |     const welcomeCard = page.locator('[class*="card"]').filter({ hasText: /welcome to mindguard/i });
  96  |     const beginBtn = welcomeCard.getByRole('button').first();
  97  |     if (await beginBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  98  |       await beginBtn.click();
  99  |     } else {
  100 |       // Fallback: click any button that contains "Begin" text
  101 |       await page.locator('button').filter({ hasText: /begin/i }).first().click();
  102 |     }
  103 |     await page.waitForTimeout(2000);
  104 |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
  105 |     expect(step).toBeTruthy();
  106 |   });
  107 | });
  108 | 
  109 | test.describe('Login Flow', () => {
  110 |   let user = testUser();
  111 |   let token = '';
  112 | 
  113 |   test.beforeAll(async () => {
  114 |     const result = await registerViaAPI(user.displayName, user.password);
  115 |     token = result.token;
  116 |   });
  117 | 
  118 |   test.afterAll(async () => {
  119 |     await deleteViaAPI(token);
  120 |   });
  121 | 
  122 |   test('login page loads correctly', async ({ page }) => {
  123 |     await page.goto('/login');
  124 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  125 |     await expect(page.locator('input').first()).toBeVisible();
  126 |   });
  127 | 
  128 |   test('valid login redirects to dashboard', async ({ page }) => {
  129 |     // Use addInitScript to inject token directly — avoids rate limiting from UI login
  130 |     await page.addInitScript(({ t, u }) => {
  131 |       localStorage.setItem('mindguard_token', t);
  132 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  133 |     }, { t: token, u: { displayName: user.displayName } });
  134 |     await page.goto('/dashboard');
  135 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  136 |   });
  137 | 
  138 |   test('wrong password shows error', async ({ page }) => {
  139 |     await page.goto('/login');
  140 |     await page.locator('input').first().fill(user.displayName);
  141 |     await page.locator('input[type="password"]').fill('wrongpassword');
  142 |     await page.getByRole('button', { name: /sign in/i }).click();
  143 |     await page.waitForTimeout(3000);
  144 |     // Error could be "Invalid credentials", "Invalid display name or password", etc.
  145 |     const hasError = await page.locator('[class*="red"], [class*="error"], [class*="border-red"]').count() > 0
  146 |       || await page.getByText(/invalid|incorrect|wrong|failed|error/i).count() > 0;
  147 |     expect(hasError).toBe(true);
  148 |   });
  149 | 
  150 |   test('empty fields show validation', async ({ page }) => {
  151 |     await page.goto('/login');
  152 |     await page.getByRole('button', { name: /sign in/i }).click();
  153 |     await page.waitForTimeout(500);
  154 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  155 |     expect(hasError).toBe(true);
  156 |   });
  157 | 
  158 |   test('password show/hide toggle works', async ({ page }) => {
  159 |     await page.goto('/login');
  160 |     const pwField = page.locator('input[type="password"]');
  161 |     await pwField.fill('testpassword');
  162 |     // Find eye icon button near password field
  163 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  164 |     if (await eyeBtn.isVisible()) {
  165 |       await eyeBtn.click();
  166 |       await page.waitForTimeout(300);
  167 |       // After toggle, the input value should still be visible (either type=text or same field)
  168 |       const inputValue = await page.locator('input').last().inputValue();
  169 |       expect(inputValue).toBeTruthy();
  170 |     }
  171 |   });
  172 | 
  173 |   test('forgot password link navigates correctly', async ({ page }) => {
  174 |     await page.goto('/login');
  175 |     await page.getByRole('link', { name: /forgot/i }).click();
```