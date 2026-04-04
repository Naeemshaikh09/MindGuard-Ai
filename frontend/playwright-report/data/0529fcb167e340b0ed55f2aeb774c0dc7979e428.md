# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> progress bar advances through steps
- Location: tests\e2e\02-auth.spec.ts:29:7

# Error details

```
Error: locator.click: Error: strict mode violation: getByRole('button', { name: /begin|start|next/i }) resolved to 3 elements:
    1) <button data-size="sm" data-slot="button" data-variant="default" class="group/button inline-flex shrink-0 items-center justify-center border-transparent bg-clip-padding font-medium whitespace-nowrap outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destruc…>Get Started</button> aka getByRole('button', { name: 'Get Started' })
    2) <button data-slot="button" data-size="default" data-variant="default" class="group/button inline-flex shrink-0 items-center justify-center border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-in…>…</button> aka getByRole('button', { name: 'Begin Your Journey' })
    3) <button id="next-logo" aria-haspopup="menu" data-next-mark="true" aria-expanded="false" aria-label="Open Next.js Dev Tools" data-nextjs-dev-tools-button="true" aria-controls="nextjs-dev-tools-menu">…</button> aka getByRole('button', { name: 'Open Next.js Dev Tools' })

Call log:
  - waiting for getByRole('button', { name: /begin|start|next/i })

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
  10  |   let token = '';
  11  | 
  12  |   test.afterAll(async () => {
  13  |     await deleteViaAPI(token);
  14  |   });
  15  | 
  16  |   test('onboarding page loads with welcome card', async ({ page }) => {
  17  |     await page.goto('/onboarding');
  18  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible();
  19  |     await expect(page.getByRole('button', { name: /begin|start|next/i })).toBeVisible();
  20  |   });
  21  | 
  22  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  23  |     await page.goto('/onboarding');
  24  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  25  |     // Should show consent/privacy step
  26  |     await expect(page.getByText(/consent|privacy|agree/i).first()).toBeVisible({ timeout: 5000 });
  27  |   });
  28  | 
  29  |   test('progress bar advances through steps', async ({ page }) => {
  30  |     await page.goto('/onboarding');
  31  |     // Step 1 of 5
  32  |     await expect(page.getByText(/step 1/i)).toBeVisible();
> 33  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
      |                                                                   ^ Error: locator.click: Error: strict mode violation: getByRole('button', { name: /begin|start|next/i }) resolved to 3 elements:
  34  |     await expect(page.getByText(/step 2/i)).toBeVisible({ timeout: 5000 });
  35  |   });
  36  | 
  37  |   test('back button works', async ({ page }) => {
  38  |     await page.goto('/onboarding');
  39  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  40  |     await page.waitForTimeout(500);
  41  |     const backBtn = page.getByRole('button', { name: /back/i });
  42  |     if (await backBtn.isVisible()) {
  43  |       await backBtn.click();
  44  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  45  |     }
  46  |   });
  47  | 
  48  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  49  |     await page.goto('/onboarding');
  50  |     // Navigate to profile step (step 3)
  51  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  52  |     await page.waitForTimeout(300);
  53  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  54  |     if (await nextBtn.isVisible()) await nextBtn.click();
  55  |     await page.waitForTimeout(300);
  56  | 
  57  |     // Find password field
  58  |     const pwField = page.locator('input[type="password"]').first();
  59  |     if (await pwField.isVisible()) {
  60  |       await pwField.fill('abc');
  61  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  62  |       await pwField.fill('StrongPass123!');
  63  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  64  |     }
  65  |   });
  66  | 
  67  |   test('profile setup — short password rejected', async ({ page }) => {
  68  |     await page.goto('/onboarding');
  69  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  70  |     await page.waitForTimeout(300);
  71  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
  72  |     if (await nextBtn.isVisible()) await nextBtn.click();
  73  |     await page.waitForTimeout(300);
  74  | 
  75  |     const pwField = page.locator('input[type="password"]').first();
  76  |     if (await pwField.isVisible()) {
  77  |       await pwField.fill('123');
  78  |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  79  |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  80  |     }
  81  |   });
  82  | 
  83  |   test('onboarding progress saved to localStorage', async ({ page }) => {
  84  |     await page.goto('/onboarding');
  85  |     await page.getByRole('button', { name: /begin|start|next/i }).click();
  86  |     await page.waitForTimeout(500);
  87  |     // Check localStorage has step saved
  88  |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
  89  |     expect(step).toBeTruthy();
  90  |   });
  91  | });
  92  | 
  93  | test.describe('Login Flow', () => {
  94  |   let user = testUser();
  95  |   let token = '';
  96  | 
  97  |   test.beforeAll(async () => {
  98  |     token = await registerViaAPI(user.displayName, user.password);
  99  |   });
  100 | 
  101 |   test.afterAll(async () => {
  102 |     await deleteViaAPI(token);
  103 |   });
  104 | 
  105 |   test('login page loads correctly', async ({ page }) => {
  106 |     await page.goto('/login');
  107 |     await expect(page.getByText(/welcome back/i)).toBeVisible();
  108 |     await expect(page.locator('input').first()).toBeVisible();
  109 |   });
  110 | 
  111 |   test('valid login redirects to dashboard', async ({ page }) => {
  112 |     await page.goto('/login');
  113 |     await page.locator('input').first().fill(user.displayName);
  114 |     await page.locator('input[type="password"]').fill(user.password);
  115 |     await page.getByRole('button', { name: /sign in/i }).click();
  116 |     await page.waitForURL(/dashboard|assessment/, { timeout: 10000 });
  117 |     expect(page.url()).toMatch(/dashboard|assessment/);
  118 |   });
  119 | 
  120 |   test('wrong password shows error', async ({ page }) => {
  121 |     await page.goto('/login');
  122 |     await page.locator('input').first().fill(user.displayName);
  123 |     await page.locator('input[type="password"]').fill('wrongpassword');
  124 |     await page.getByRole('button', { name: /sign in/i }).click();
  125 |     await expect(page.getByText(/invalid|incorrect|wrong/i)).toBeVisible({ timeout: 5000 });
  126 |   });
  127 | 
  128 |   test('empty fields show validation', async ({ page }) => {
  129 |     await page.goto('/login');
  130 |     await page.getByRole('button', { name: /sign in/i }).click();
  131 |     // HTML5 validation or custom error
  132 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  133 |     expect(hasError).toBe(true);
```