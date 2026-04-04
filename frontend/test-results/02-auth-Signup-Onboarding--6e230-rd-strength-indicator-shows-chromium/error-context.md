# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> profile setup — password strength indicator shows
- Location: tests\e2e\02-auth.spec.ts:52:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: /next|continue|agree/i }).first()
    - locator resolved to <button disabled data-slot="button" data-size="default" data-variant="default" class="group/button inline-flex items-center justify-center border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-in…>…</button>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is not enabled
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is not enabled
    - retrying click action
      - waiting 100ms
    54 × waiting for element to be visible, enabled and stable
       - element is not enabled
     - retrying click action
       - waiting 500ms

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
        - paragraph [ref=e40]: Step 2 of 5 — Privacy
        - paragraph [ref=e41]: 40% complete
      - generic [ref=e43]:
        - heading "Before we begin" [level=2] [ref=e44]
        - paragraph [ref=e45]: Please read and agree to continue.
        - generic [ref=e46]:
          - generic [ref=e47]:
            - img [ref=e49]
            - generic [ref=e52]:
              - paragraph [ref=e53]: Your data stays private
              - paragraph [ref=e54]: Anonymous by default. You control what you share.
          - generic [ref=e55]:
            - img [ref=e57]
            - generic [ref=e60]:
              - paragraph [ref=e61]: AI transparency
              - paragraph [ref=e62]: AI provides supportive guidance — not clinical diagnosis.
          - generic [ref=e63]:
            - img [ref=e65]
            - generic [ref=e67]:
              - paragraph [ref=e68]: Not a replacement
              - paragraph [ref=e69]: "For emergencies, please contact iCall: 9152987821 or 112."
          - generic [ref=e70]:
            - img [ref=e72]
            - generic [ref=e74]:
              - paragraph [ref=e75]: You stay in control
              - paragraph [ref=e76]: Delete your data anytime from Settings.
        - generic [ref=e77]:
          - checkbox "I understand MindGuard AI is an emotional wellness support platform, not a replacement for licensed care. I consent to continue with a privacy-aware, AI-assisted experience." [ref=e78]
          - generic [ref=e79] [cursor=pointer]: I understand MindGuard AI is an emotional wellness support platform, not a replacement for licensed care. I consent to continue with a privacy-aware, AI-assisted experience.
        - generic [ref=e80]:
          - button "Back" [ref=e81]
          - button "Continue" [disabled]:
            - text: Continue
            - img
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e87] [cursor=pointer]:
    - img [ref=e88]
  - alert [ref=e91]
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
  54  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  55  |     await page.waitForTimeout(300);
  56  |     // Navigate to step 3 (profile) — use .first() to avoid strict mode violation
  57  |     await page.getByRole('button', { name: /begin your journey/i }).first().click();
  58  |     await page.waitForTimeout(300);
  59  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
> 60  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) await nextBtn.click();
      |                                                                                      ^ Error: locator.click: Test timeout of 30000ms exceeded.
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
  143 |     // Wait for the error to appear (API call takes time)
  144 |     await page.waitForSelector('[class*="red"], [class*="border-red"], [class*="bg-red"]', { timeout: 8000 }).catch(() => {});
  145 |     const hasError = await page.locator('[class*="red"], [class*="border-red"], [class*="bg-red"]').count() > 0
  146 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try/i).count() > 0;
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
```