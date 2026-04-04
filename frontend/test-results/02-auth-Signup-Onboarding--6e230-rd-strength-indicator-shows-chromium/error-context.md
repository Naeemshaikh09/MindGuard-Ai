# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> profile setup — password strength indicator shows
- Location: tests\e2e\02-auth.spec.ts:52:7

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
  12  |     // Wait for mounted state — onboarding returns null until useEffect sets mounted=true
  13  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  14  |     await page.waitForTimeout(300);
  15  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 8000 });
  16  |     await expect(page.getByRole('button', { name: /begin|start|next/i }).first()).toBeVisible();
  17  |   });
  18  | 
  19  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  20  |     await page.goto('/onboarding');
  21  |     await page.waitForLoadState('domcontentloaded');
  22  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  23  |     await page.waitForTimeout(500);
  24  |     // Should advance — step counter or new content
  25  |     await expect(page.locator('body')).toBeVisible();
  26  |   });
  27  | 
  28  |   test('progress bar advances through steps', async ({ page }) => {
  29  |     await page.goto('/onboarding');
  30  |     await page.waitForLoadState('domcontentloaded');
  31  |     // Step 1 indicator
  32  |     const stepText = page.getByText(/step 1|1 of/i);
  33  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  34  |       await page.getByRole('button', { name: /begin|start|next/i }).click();
  35  |       await page.waitForTimeout(500);
  36  |       await expect(page.locator('body')).toBeVisible();
  37  |     }
  38  |   });
  39  | 
  40  |   test('back button works', async ({ page }) => {
  41  |     await page.goto('/onboarding');
  42  |     await page.waitForLoadState('domcontentloaded');
  43  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  44  |     await page.waitForTimeout(500);
  45  |     const backBtn = page.getByRole('button', { name: /back/i });
  46  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  47  |       await backBtn.click();
  48  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  49  |     }
  50  |   });
  51  | 
  52  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  53  |     await page.goto('/onboarding');
  54  |     await page.waitForLoadState('domcontentloaded');
  55  |     // Navigate to step 3 (profile)
> 56  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
      |                                                                   ^ Error: locator.click: Error: strict mode violation: getByRole('button', { name: /begin|start|next/i }) resolved to 3 elements:
  57  |     await page.waitForTimeout(300);
  58  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  59  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  60  |     await page.waitForTimeout(300);
  61  | 
  62  |     const pwField = page.locator('input[type="password"]').first();
  63  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  64  |       await pwField.fill('abc');
  65  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  66  |       await pwField.fill('StrongPass123!');
  67  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  68  |     }
  69  |   });
  70  | 
  71  |   test('profile setup — short password rejected', async ({ page }) => {
  72  |     await page.goto('/onboarding');
  73  |     await page.waitForLoadState('domcontentloaded');
  74  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  75  |     await page.waitForTimeout(300);
  76  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  77  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
  78  |     await page.waitForTimeout(300);
  79  | 
  80  |     const pwField = page.locator('input[type="password"]').first();
  81  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  82  |       await pwField.fill('123');
  83  |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  84  |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  85  |     }
  86  |   });
  87  | 
  88  |   test('onboarding progress saved to localStorage', async ({ page }) => {
  89  |     await page.goto('/onboarding');
  90  |     await page.waitForLoadState('networkidle').catch(() => {});
  91  |     await page.waitForTimeout(500);
  92  |     // Find the WelcomeCard "Begin Your Journey" button specifically
  93  |     // It's inside the card, not the navbar "Get Started"
  94  |     const welcomeCard = page.locator('[class*="card"]').filter({ hasText: /welcome to mindguard/i });
  95  |     const beginBtn = welcomeCard.getByRole('button').first();
  96  |     if (await beginBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  97  |       await beginBtn.click();
  98  |     } else {
  99  |       // Fallback: click any button that contains "Begin" text
  100 |       await page.locator('button').filter({ hasText: /begin/i }).first().click();
  101 |     }
  102 |     await page.waitForTimeout(2000);
  103 |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
  104 |     expect(step).toBeTruthy();
  105 |   });
  106 | });
  107 | 
  108 | test.describe('Login Flow', () => {
  109 |   let user = testUser();
  110 |   let token = '';
  111 | 
  112 |   test.beforeAll(async () => {
  113 |     const result = await registerViaAPI(user.displayName, user.password);
  114 |     token = result.token;
  115 |   });
  116 | 
  117 |   test.afterAll(async () => {
  118 |     await deleteViaAPI(token);
  119 |   });
  120 | 
  121 |   test('login page loads correctly', async ({ page }) => {
  122 |     await page.goto('/login');
  123 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  124 |     await expect(page.locator('input').first()).toBeVisible();
  125 |   });
  126 | 
  127 |   test('valid login redirects to dashboard', async ({ page }) => {
  128 |     // Use addInitScript to inject token directly — avoids rate limiting from UI login
  129 |     await page.addInitScript(({ t, u }) => {
  130 |       localStorage.setItem('mindguard_token', t);
  131 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  132 |     }, { t: token, u: { displayName: user.displayName } });
  133 |     await page.goto('/dashboard');
  134 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  135 |   });
  136 | 
  137 |   test('wrong password shows error', async ({ page }) => {
  138 |     await page.goto('/login');
  139 |     await page.locator('input').first().fill(user.displayName);
  140 |     await page.locator('input[type="password"]').fill('wrongpassword');
  141 |     await page.getByRole('button', { name: /sign in/i }).click();
  142 |     await page.waitForTimeout(3000);
  143 |     // Error div has text-red-600 class and shows "Invalid credentials"
  144 |     const hasError = await page.locator('[class*="red-"]').count() > 0
  145 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials/i).count() > 0;
  146 |     expect(hasError).toBe(true);
  147 |   });
  148 | 
  149 |   test('empty fields show validation', async ({ page }) => {
  150 |     await page.goto('/login');
  151 |     await page.getByRole('button', { name: /sign in/i }).click();
  152 |     await page.waitForTimeout(500);
  153 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  154 |     expect(hasError).toBe(true);
  155 |   });
  156 | 
```