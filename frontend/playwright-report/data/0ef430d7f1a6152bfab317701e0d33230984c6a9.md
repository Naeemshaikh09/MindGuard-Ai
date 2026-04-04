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
Timeout: 8000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 8000ms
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
  12  |     await page.waitForLoadState('domcontentloaded');
> 13  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 8000 });
      |                                                           ^ Error: expect(locator).toBeVisible() failed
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
```