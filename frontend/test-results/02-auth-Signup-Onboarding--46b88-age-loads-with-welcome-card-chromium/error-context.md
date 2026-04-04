# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding page loads with welcome card
- Location: tests\e2e\02-auth.spec.ts:10:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/welcome to mindguard/i)
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for getByText(/welcome to mindguard/i)

```

# Page snapshot

```yaml
- generic [active]:
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e6] [cursor=pointer]:
    - img [ref=e7]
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
> 15  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 10000 });
      |                                                           ^ Error: expect(locator).toBeVisible() failed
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
```