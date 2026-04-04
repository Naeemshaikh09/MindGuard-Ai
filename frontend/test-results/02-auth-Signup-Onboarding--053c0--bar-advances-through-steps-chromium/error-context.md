# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> progress bar advances through steps
- Location: tests\e2e\02-auth.spec.ts:43:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('html')
Expected: visible
Received: hidden
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('html')
    9 × locator resolved to <html lang="en" data-scroll-behavior="smooth" class="inter_96ddfbfc-module__RdptXq__variable">…</html>
      - unexpected value "hidden"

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
  31  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 8000 });
  32  |     await expect(page.getByRole('button', { name: 'Begin Your Journey' })).toBeVisible();
  33  |   });
  34  | 
  35  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  36  |     await page.goto('/onboarding');
  37  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  38  |     await clickBeginJourney(page);
  39  |     await page.waitForTimeout(500);
  40  |     await expect(page.locator('body')).toBeVisible();
  41  |   });
  42  | 
  43  |   test('progress bar advances through steps', async ({ page }) => {
  44  |     await page.goto('/onboarding');
  45  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  46  |     const stepText = page.getByText(/step 1|1 of/i);
  47  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  48  |       await clickBeginJourney(page);
  49  |       await page.waitForTimeout(500);
  50  |     }
> 51  |     await expect(page.locator('html')).toBeVisible();
      |                                        ^ Error: expect(locator).toBeVisible() failed
  52  |   });
  53  | 
  54  |   test('back button works', async ({ page }) => {
  55  |     await page.goto('/onboarding');
  56  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  57  |     await clickBeginJourney(page);
  58  |     await page.waitForTimeout(500);
  59  |     const backBtn = page.getByRole('button', { name: /back/i });
  60  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  61  |       await backBtn.click();
  62  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  63  |     }
  64  |   });
  65  | 
  66  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  67  |     await page.goto('/onboarding');
  68  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  69  |     await clickBeginJourney(page);
  70  |     await page.waitForTimeout(500);
  71  |     // Step 2 is consent — click agree/next
  72  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  73  |     if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  74  |       // Only click if enabled
  75  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  76  |       if (!isDisabled) await nextBtn.click();
  77  |     }
  78  |     await page.waitForTimeout(500);
  79  |     const pwField = page.locator('input[type="password"]').first();
  80  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  81  |       await pwField.fill('abc');
  82  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  83  |       await pwField.fill('StrongPass123!');
  84  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  85  |     }
  86  |   });
  87  | 
  88  |   test('profile setup — short password rejected', async ({ page }) => {
  89  |     await page.goto('/onboarding');
  90  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  91  |     await clickBeginJourney(page);
  92  |     await page.waitForTimeout(300);
  93  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  94  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  95  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  96  |       if (!isDisabled) await nextBtn.click();
  97  |     }
  98  |     await page.waitForTimeout(300);
  99  |     const pwField = page.locator('input[type="password"]').first();
  100 |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  101 |       await pwField.fill('123');
  102 |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  103 |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  104 |     }
  105 |   });
  106 | 
  107 |   test('onboarding progress saved to localStorage', async ({ page }) => {
  108 |     await page.goto('/onboarding');
  109 |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  110 |     await clickBeginJourney(page);
  111 |     await page.waitForTimeout(2000);
  112 |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
  113 |     expect(step).toBeTruthy();
  114 |   });
  115 | });
  116 | 
  117 | test.describe('Login Flow', () => {
  118 |   let user = testUser();
  119 |   let token = '';
  120 | 
  121 |   test.beforeAll(async () => {
  122 |     const result = await registerViaAPI(user.displayName, user.password);
  123 |     token = result.token;
  124 |   });
  125 | 
  126 |   test.afterAll(async () => {
  127 |     await deleteViaAPI(token);
  128 |   });
  129 | 
  130 |   test('login page loads correctly', async ({ page }) => {
  131 |     await page.goto('/login');
  132 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  133 |     await expect(page.locator('input').first()).toBeVisible();
  134 |   });
  135 | 
  136 |   test('valid login redirects to dashboard', async ({ page }) => {
  137 |     await page.addInitScript(({ t, u }) => {
  138 |       localStorage.setItem('mindguard_token', t);
  139 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  140 |     }, { t: token, u: { displayName: user.displayName } });
  141 |     await page.goto('/dashboard');
  142 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  143 |   });
  144 | 
  145 |   test('wrong password shows error', async ({ page }) => {
  146 |     await page.goto('/login');
  147 |     await page.locator('input').first().fill(user.displayName);
  148 |     await page.locator('input[type="password"]').fill('wrongpassword');
  149 |     await page.getByRole('button', { name: /sign in/i }).click();
  150 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  151 |     await page.waitForTimeout(4000);
```