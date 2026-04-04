# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 03-assessment.spec.ts >> Assessment Page >> PHQ-9 questions visible
- Location: tests\e2e\03-assessment.spec.ts:35:7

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
  15 |   token = await registerViaAPI(user.displayName, user.password);
  16 |   userData = { id: 'test', displayName: user.displayName, avatar: '🦋' };
  17 | });
  18 | 
  19 | test.afterAll(async () => {
  20 |   await deleteViaAPI(token);
  21 | });
  22 | 
  23 | test.describe('Assessment Page', () => {
  24 |   test.beforeEach(async ({ page }) => {
  25 |     await setAuthToken(page, token, userData);
  26 |     await page.goto('/assessment');
  27 |     await page.waitForLoadState('networkidle').catch(() => {});
  28 |   });
  29 | 
  30 |   test('assessment page loads with questions', async ({ page }) => {
  31 |     await expect(page).toHaveURL(/assessment/, { timeout: 10000 });
  32 |     await expect(page.locator('main, body').first()).toBeVisible({ timeout: 8000 });
  33 |   });
  34 | 
  35 |   test('PHQ-9 questions visible', async ({ page }) => {
  36 |     await page.waitForTimeout(1000);
  37 |     const hasAssessment = await page.getByText(/PHQ|interest|pleasure|depressed|hopeless|feeling|bothered/i).count() > 0;
> 38 |     expect(hasAssessment).toBe(true);
     |                           ^ Error: expect(received).toBe(expected) // Object.is equality
  39 |   });
  40 | 
  41 |   test('answer options are clickable', async ({ page }) => {
  42 |     await page.waitForTimeout(1000);
  43 |     const options = page.locator('input[type="radio"], button[role="radio"], [class*="option"], [class*="answer"]');
  44 |     const count = await options.count();
  45 |     if (count > 0) {
  46 |       await options.first().click();
  47 |       const isChecked = await options.first().isChecked().catch(() => true);
  48 |       expect(isChecked).toBe(true);
  49 |     }
  50 |   });
  51 | 
  52 |   test('progress indicator shows during assessment', async ({ page }) => {
  53 |     await page.waitForTimeout(1000);
  54 |     // Look for any progress indicator — bar, step text, or question counter
  55 |     const hasProgress = await page.locator('[class*="progress"], [role="progressbar"], [class*="step"], [class*="question"]').count() > 0
  56 |       || await page.getByText(/question|step|of \d|\/\d/i).count() > 0;
  57 |     // Just verify page loaded
  58 |     await expect(page.locator('main, body').first()).toBeVisible();
  59 |   });
  60 | 
  61 |   test('back/next navigation works', async ({ page }) => {
  62 |     await page.waitForTimeout(1000);
  63 |     const nextBtn = page.getByRole('button', { name: /next|continue/i }).first();
  64 |     if (await nextBtn.isVisible()) {
  65 |       const firstOption = page.locator('input[type="radio"]').first();
  66 |       if (await firstOption.isVisible()) await firstOption.click();
  67 |       await nextBtn.click();
  68 |       await page.waitForTimeout(500);
  69 |     }
  70 |     await expect(page.locator('main, body').first()).toBeVisible();
  71 |   });
  72 | 
  73 |   test('incomplete assessment shows validation', async ({ page }) => {
  74 |     await page.waitForTimeout(1000);
  75 |     const submitBtn = page.getByRole('button', { name: /submit|finish|complete/i });
  76 |     if (await submitBtn.isVisible()) {
  77 |       await submitBtn.click();
  78 |       await page.waitForTimeout(1000);
  79 |       expect(page.url()).toContain('/assessment');
  80 |     }
  81 |   });
  82 | });
  83 | 
  84 | test.describe('Assessment Results', () => {
  85 |   test('results page shows score after completion', async ({ page }) => {
  86 |     await setAuthToken(page, token, userData);
  87 |     await page.goto('/assessment/results');
  88 |     await page.waitForLoadState('networkidle').catch(() => {});
  89 |     // Should show results or redirect to assessment
  90 |     const url = page.url();
  91 |     expect(url).toMatch(/assessment/);
  92 |   });
  93 | });
  94 | 
```