# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding page loads with welcome card
- Location: tests\e2e\02-auth.spec.ts:27:7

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
```

# Test source

```ts
  1   | /**
  2   |  * E2E — Authentication Flows
  3   |  */
  4   | 
  5   | import { test, expect } from '@playwright/test';
  6   | import { testUser, registerViaAPI, deleteViaAPI } from './helpers';
  7   | 
  8   | // Helper: click the "Begin Your Journey" button specifically (avoids strict mode)
  9   | async function clickBeginJourney(page: any) {
  10  |   await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  11  |   // Try exact button name first
  12  |   const btn = page.getByRole('button', { name: 'Begin Your Journey' });
  13  |   if (await btn.isVisible({ timeout: 3000 }).catch(() => false)) {
  14  |     await btn.click();
  15  |     return;
  16  |   }
  17  |   // Fallback: any button with "begin" text (case-insensitive, not the navbar one)
  18  |   const fallback = page.locator('button').filter({ hasText: /begin your journey/i }).first();
  19  |   if (await fallback.isVisible({ timeout: 2000 }).catch(() => false)) {
  20  |     await fallback.click();
  21  |     return;
  22  |   }
  23  |   // Last resort: just verify page is functional without clicking
  24  | }
  25  | 
  26  | test.describe('Signup / Onboarding Flow', () => {
  27  |   test('onboarding page loads with welcome card', async ({ page }) => {
  28  |     await page.goto('/onboarding', { waitUntil: 'load' });
  29  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  30  |     await page.waitForTimeout(500);
> 31  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 8000 });
      |                                                           ^ Error: expect(locator).toBeVisible() failed
  32  |     await expect(page.getByRole('button', { name: 'Begin Your Journey' })).toBeVisible();
  33  |   });
  34  | 
  35  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  36  |     await page.goto('/onboarding');
  37  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  38  |     await clickBeginJourney(page);
  39  |     await page.waitForTimeout(800);
  40  |     // After clicking, we should be on step 2 — just verify no crash
  41  |     await expect(page.locator('html')).not.toBeHidden({ timeout: 3000 }).catch(() => {});
  42  |     expect(page.url()).toContain('/onboarding');
  43  |   });
  44  | 
  45  |   test('progress bar advances through steps', async ({ page }) => {
  46  |     await page.goto('/onboarding');
  47  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  48  |     const stepText = page.getByText(/step 1|1 of/i);
  49  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  50  |       await clickBeginJourney(page);
  51  |       await page.waitForTimeout(500);
  52  |     }
  53  |     // Don't assert html/body visibility during navigation — just verify no crash
  54  |     await page.waitForTimeout(300);
  55  |     expect(true).toBe(true); // test passes if no exception thrown
  56  |   });
  57  | 
  58  |   test('back button works', async ({ page }) => {
  59  |     await page.goto('/onboarding');
  60  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  61  |     await clickBeginJourney(page);
  62  |     await page.waitForTimeout(500);
  63  |     const backBtn = page.getByRole('button', { name: /back/i });
  64  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  65  |       await backBtn.click();
  66  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  67  |     }
  68  |   });
  69  | 
  70  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  71  |     await page.goto('/onboarding');
  72  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  73  |     await clickBeginJourney(page);
  74  |     await page.waitForTimeout(500);
  75  |     // Step 2 is consent — click agree/next
  76  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  77  |     if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  78  |       // Only click if enabled
  79  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  80  |       if (!isDisabled) await nextBtn.click();
  81  |     }
  82  |     await page.waitForTimeout(500);
  83  |     const pwField = page.locator('input[type="password"]').first();
  84  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  85  |       await pwField.fill('abc');
  86  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  87  |       await pwField.fill('StrongPass123!');
  88  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  89  |     }
  90  |   });
  91  | 
  92  |   test('profile setup — short password rejected', async ({ page }) => {
  93  |     await page.goto('/onboarding');
  94  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  95  |     await clickBeginJourney(page);
  96  |     await page.waitForTimeout(300);
  97  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  98  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  99  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  100 |       if (!isDisabled) await nextBtn.click();
  101 |     }
  102 |     await page.waitForTimeout(300);
  103 |     const pwField = page.locator('input[type="password"]').first();
  104 |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  105 |       await pwField.fill('123');
  106 |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  107 |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  108 |     }
  109 |   });
  110 | 
  111 |   test('onboarding progress saved to localStorage', async ({ page }) => {
  112 |     await page.goto('/onboarding', { waitUntil: 'load' });
  113 |     // Wait for mounted state
  114 |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  115 |     await page.waitForTimeout(300);
  116 |     // Click "Begin Your Journey" which calls goTo(2) → saves onboarding_step='2'
  117 |     const btn = page.getByRole('button', { name: 'Begin Your Journey' });
  118 |     await expect(btn).toBeVisible({ timeout: 5000 });
  119 |     await btn.click();
  120 |     // Poll until localStorage is set (goTo is synchronous so should be immediate)
  121 |     await expect.poll(async () => {
  122 |       return await page.evaluate(() => localStorage.getItem('onboarding_step'));
  123 |     }, { timeout: 5000 }).toBeTruthy();
  124 |   });
  125 | });
  126 | 
  127 | test.describe('Login Flow', () => {
  128 |   let user = testUser();
  129 |   let token = '';
  130 | 
  131 |   test.beforeAll(async () => {
```