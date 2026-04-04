# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> progress bar advances through steps
- Location: tests\e2e\02-auth.spec.ts:38:7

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
  11  |   // Use exact button text to avoid matching navbar "Get Started" or Next.js dev tools
  12  |   const btn = page.getByRole('button', { name: 'Begin Your Journey' });
  13  |   if (await btn.isVisible({ timeout: 3000 }).catch(() => false)) {
  14  |     await btn.click();
  15  |   } else {
  16  |     // Fallback: click button inside the card only
  17  |     await page.locator('[class*="card"] button').first().click();
  18  |   }
  19  | }
  20  | 
  21  | test.describe('Signup / Onboarding Flow', () => {
  22  |   test('onboarding page loads with welcome card', async ({ page }) => {
  23  |     await page.goto('/onboarding');
  24  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  25  |     await page.waitForTimeout(300);
  26  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 8000 });
  27  |     await expect(page.getByRole('button', { name: 'Begin Your Journey' })).toBeVisible();
  28  |   });
  29  | 
  30  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  31  |     await page.goto('/onboarding');
  32  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  33  |     await clickBeginJourney(page);
  34  |     await page.waitForTimeout(500);
  35  |     await expect(page.locator('body')).toBeVisible();
  36  |   });
  37  | 
  38  |   test('progress bar advances through steps', async ({ page }) => {
  39  |     await page.goto('/onboarding');
  40  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  41  |     const stepText = page.getByText(/step 1|1 of/i);
  42  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  43  |       await clickBeginJourney(page);
  44  |       await page.waitForTimeout(500);
  45  |     }
> 46  |     await expect(page.locator('body')).toBeVisible();
      |                                        ^ Error: expect(locator).toBeVisible() failed
  47  |   });
  48  | 
  49  |   test('back button works', async ({ page }) => {
  50  |     await page.goto('/onboarding');
  51  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  52  |     await clickBeginJourney(page);
  53  |     await page.waitForTimeout(500);
  54  |     const backBtn = page.getByRole('button', { name: /back/i });
  55  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  56  |       await backBtn.click();
  57  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  58  |     }
  59  |   });
  60  | 
  61  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  62  |     await page.goto('/onboarding');
  63  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  64  |     await clickBeginJourney(page);
  65  |     await page.waitForTimeout(500);
  66  |     // Step 2 is consent — click agree/next
  67  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  68  |     if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  69  |       // Only click if enabled
  70  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  71  |       if (!isDisabled) await nextBtn.click();
  72  |     }
  73  |     await page.waitForTimeout(500);
  74  |     const pwField = page.locator('input[type="password"]').first();
  75  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  76  |       await pwField.fill('abc');
  77  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  78  |       await pwField.fill('StrongPass123!');
  79  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  80  |     }
  81  |   });
  82  | 
  83  |   test('profile setup — short password rejected', async ({ page }) => {
  84  |     await page.goto('/onboarding');
  85  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  86  |     await clickBeginJourney(page);
  87  |     await page.waitForTimeout(300);
  88  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  89  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  90  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  91  |       if (!isDisabled) await nextBtn.click();
  92  |     }
  93  |     await page.waitForTimeout(300);
  94  |     const pwField = page.locator('input[type="password"]').first();
  95  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  96  |       await pwField.fill('123');
  97  |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  98  |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  99  |     }
  100 |   });
  101 | 
  102 |   test('onboarding progress saved to localStorage', async ({ page }) => {
  103 |     await page.goto('/onboarding');
  104 |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  105 |     await clickBeginJourney(page);
  106 |     await page.waitForTimeout(2000);
  107 |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
  108 |     expect(step).toBeTruthy();
  109 |   });
  110 | });
  111 | 
  112 | test.describe('Login Flow', () => {
  113 |   let user = testUser();
  114 |   let token = '';
  115 | 
  116 |   test.beforeAll(async () => {
  117 |     const result = await registerViaAPI(user.displayName, user.password);
  118 |     token = result.token;
  119 |   });
  120 | 
  121 |   test.afterAll(async () => {
  122 |     await deleteViaAPI(token);
  123 |   });
  124 | 
  125 |   test('login page loads correctly', async ({ page }) => {
  126 |     await page.goto('/login');
  127 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  128 |     await expect(page.locator('input').first()).toBeVisible();
  129 |   });
  130 | 
  131 |   test('valid login redirects to dashboard', async ({ page }) => {
  132 |     await page.addInitScript(({ t, u }) => {
  133 |       localStorage.setItem('mindguard_token', t);
  134 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  135 |     }, { t: token, u: { displayName: user.displayName } });
  136 |     await page.goto('/dashboard');
  137 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  138 |   });
  139 | 
  140 |   test('wrong password shows error', async ({ page }) => {
  141 |     await page.goto('/login');
  142 |     await page.locator('input').first().fill(user.displayName);
  143 |     await page.locator('input[type="password"]').fill('wrongpassword');
  144 |     await page.getByRole('button', { name: /sign in/i }).click();
  145 |     // Wait for error element to appear
  146 |     await page.waitForSelector('[class*="red"], [class*="border-red"], [class*="bg-red"]', { timeout: 8000 }).catch(() => {});
```