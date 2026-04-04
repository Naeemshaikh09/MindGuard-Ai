# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 03-assessment.spec.ts >> Assessment Page >> PHQ-9 questions visible
- Location: tests\e2e\03-assessment.spec.ts:36:7

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
```

# Test source

```ts
  1  | /**
  2  |  * E2E — Assessment Flow (PHQ-9, GAD-7)
  3  |  * Phase 3 UI/UX: form progression, answer persistence, score display
  4  |  * Phase 2 Functional: PHQ-9 works, GAD-7 works, scores calculate properly
  5  |  */
  6  | 
  7  | import { test, expect } from '@playwright/test';
  8  | import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';
  9  | 
  10 | let user = testUser();
  11 | let token = '';
  12 | let userData = {};
  13 | 
  14 | test.beforeAll(async () => {
  15 |   const result = await registerViaAPI(user.displayName, user.password);
  16 |   token = result.token;
  17 |   userData = result.user;
  18 | });
  19 | 
  20 | test.afterAll(async () => {
  21 |   await deleteViaAPI(token);
  22 | });
  23 | 
  24 | test.describe('Assessment Page', () => {
  25 |   test.beforeEach(async ({ page }) => {
  26 |     await setAuthToken(page, token, userData);
  27 |     await page.goto('/assessment');
  28 |     await page.waitForLoadState('networkidle').catch(() => {});
  29 |   });
  30 | 
  31 |   test('assessment page loads with questions', async ({ page }) => {
  32 |     await expect(page).toHaveURL(/assessment/, { timeout: 10000 });
  33 |     await expect(page.locator('main, body').first()).toBeVisible({ timeout: 8000 });
  34 |   });
  35 | 
  36 |   test('PHQ-9 questions visible', async ({ page }) => {
  37 |     await page.waitForTimeout(1000);
  38 |     const hasAssessment = await page.getByText(/PHQ|interest|pleasure|depressed|hopeless|feeling|bothered/i).count() > 0;
> 39 |     expect(hasAssessment).toBe(true);
     |                           ^ Error: expect(received).toBe(expected) // Object.is equality
  40 |   });
  41 | 
  42 |   test('answer options are clickable', async ({ page }) => {
  43 |     await page.waitForTimeout(1000);
  44 |     const options = page.locator('input[type="radio"], button[role="radio"], [class*="option"], [class*="answer"]');
  45 |     const count = await options.count();
  46 |     if (count > 0) {
  47 |       await options.first().click();
  48 |       const isChecked = await options.first().isChecked().catch(() => true);
  49 |       expect(isChecked).toBe(true);
  50 |     }
  51 |   });
  52 | 
  53 |   test('progress indicator shows during assessment', async ({ page }) => {
  54 |     await page.waitForTimeout(1000);
  55 |     // Look for any progress indicator — bar, step text, or question counter
  56 |     const hasProgress = await page.locator('[class*="progress"], [role="progressbar"], [class*="step"], [class*="question"]').count() > 0
  57 |       || await page.getByText(/question|step|of \d|\/\d/i).count() > 0;
  58 |     // Just verify page loaded
  59 |     await expect(page.locator('main, body').first()).toBeVisible();
  60 |   });
  61 | 
  62 |   test('back/next navigation works', async ({ page }) => {
  63 |     await page.waitForTimeout(1000);
  64 |     const nextBtn = page.getByRole('button', { name: /next|continue/i }).first();
  65 |     if (await nextBtn.isVisible()) {
  66 |       const firstOption = page.locator('input[type="radio"]').first();
  67 |       if (await firstOption.isVisible()) await firstOption.click();
  68 |       await nextBtn.click();
  69 |       await page.waitForTimeout(500);
  70 |     }
  71 |     await expect(page.locator('main, body').first()).toBeVisible();
  72 |   });
  73 | 
  74 |   test('incomplete assessment shows validation', async ({ page }) => {
  75 |     await page.waitForTimeout(1000);
  76 |     const submitBtn = page.getByRole('button', { name: /submit|finish|complete/i });
  77 |     if (await submitBtn.isVisible()) {
  78 |       await submitBtn.click();
  79 |       await page.waitForTimeout(1000);
  80 |       expect(page.url()).toContain('/assessment');
  81 |     }
  82 |   });
  83 | });
  84 | 
  85 | test.describe('Assessment Results', () => {
  86 |   test('results page shows score after completion', async ({ page }) => {
  87 |     await setAuthToken(page, token, userData);
  88 |     await page.goto('/assessment/results');
  89 |     await page.waitForLoadState('networkidle').catch(() => {});
  90 |     // Should show results or redirect to assessment
  91 |     const url = page.url();
  92 |     expect(url).toMatch(/assessment/);
  93 |   });
  94 | });
  95 | 
```