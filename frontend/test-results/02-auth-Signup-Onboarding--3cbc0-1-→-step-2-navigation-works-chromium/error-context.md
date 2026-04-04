# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> step 1 → step 2 navigation works
- Location: tests\e2e\02-auth.spec.ts:19:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('body')
Expected: visible
Received: hidden
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('body')
    9 × locator resolved to <body>…</body>
      - unexpected value "hidden"

```

# Page snapshot

```yaml
- generic:
  - region "Notifications alt+T"
  - generic [active]:
    - menu "Next.js Dev Tools Items" [ref=e1]:
      - generic [ref=e2]:
        - generic "Loading..." [ref=e3]:
          - generic [ref=e4]: Route
          - img [ref=e6]
        - generic "Turbopack is enabled." [ref=e8]:
          - generic [ref=e9]: Bundler
          - generic [ref=e10]: Turbopack
        - menuitem "Route Info" [ref=e11] [cursor=pointer]:
          - generic [ref=e12]: Route Info
          - img [ref=e14]
      - menuitem "Preferences" [ref=e17]:
        - generic [ref=e18]: Preferences
        - img [ref=e20]
    - button "Close Next.js Dev Tools" [expanded] [ref=e27] [cursor=pointer]:
      - img [ref=e28]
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
> 25  |     await expect(page.locator('body')).toBeVisible();
      |                                        ^ Error: expect(locator).toBeVisible() failed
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
```