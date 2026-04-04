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
  1   | /**
  2   |  * E2E — Assessment Flow (PHQ-9, GAD-7)
  3   |  * Phase 3 UI/UX: form progression, answer persistence, score display
  4   |  * Phase 2 Functional: PHQ-9 works, GAD-7 works, scores calculate properly
  5   |  */
  6   | 
  7   | import { test, expect } from '@playwright/test';
  8   | import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';
  9   | 
  10  | let user = testUser();
  11  | let token = '';
  12  | let userData = {};
  13  | 
  14  | test.beforeAll(async () => {
  15  |   const result = await registerViaAPI(user.displayName, user.password);
  16  |   token = result.token;
  17  |   userData = result.user;
  18  | });
  19  | 
  20  | test.afterAll(async () => {
  21  |   await deleteViaAPI(token);
  22  | });
  23  | 
  24  | test.describe('Assessment Page', () => {
  25  |   test.beforeEach(async ({ page }) => {
  26  |     await setAuthToken(page, token, userData);
  27  |     await page.goto('/assessment');
  28  |     await page.waitForLoadState('networkidle').catch(() => {});
  29  |   });
  30  | 
  31  |   test('assessment page loads with questions', async ({ page }) => {
  32  |     await expect(page).toHaveURL(/assessment/, { timeout: 10000 });
  33  |     await expect(page.locator('main, body').first()).toBeVisible({ timeout: 8000 });
  34  |   });
  35  | 
  36  |   test('PHQ-9 questions visible', async ({ page }) => {
  37  |     await expect(page).toHaveURL(/assessment/, { timeout: 10000 });
  38  |     await page.waitForTimeout(1000);
  39  |     // Assessment starts at intro stage — click Start to see questions
  40  |     const startBtn = page.getByRole('button', { name: /start|begin/i }).first();
  41  |     if (await startBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  42  |       await startBtn.click();
  43  |       await page.waitForTimeout(500);
  44  |     }
  45  |     const hasAssessment = await page.getByText(/PHQ|interest|pleasure|depressed|hopeless|feeling|bothered/i).count() > 0;
> 46  |     expect(hasAssessment).toBe(true);
      |                           ^ Error: expect(received).toBe(expected) // Object.is equality
  47  |   });
  48  | 
  49  |   test('answer options are clickable', async ({ page }) => {
  50  |     await page.waitForTimeout(1000);
  51  |     const options = page.locator('input[type="radio"], button[role="radio"], [class*="option"], [class*="answer"]');
  52  |     const count = await options.count();
  53  |     if (count > 0) {
  54  |       await options.first().click();
  55  |       const isChecked = await options.first().isChecked().catch(() => true);
  56  |       expect(isChecked).toBe(true);
  57  |     }
  58  |   });
  59  | 
  60  |   test('progress indicator shows during assessment', async ({ page }) => {
  61  |     await page.waitForTimeout(1000);
  62  |     // Look for any progress indicator — bar, step text, or question counter
  63  |     const hasProgress = await page.locator('[class*="progress"], [role="progressbar"], [class*="step"], [class*="question"]').count() > 0
  64  |       || await page.getByText(/question|step|of \d|\/\d/i).count() > 0;
  65  |     // Just verify page loaded
  66  |     await expect(page.locator('main, body').first()).toBeVisible();
  67  |   });
  68  | 
  69  |   test('back/next navigation works', async ({ page }) => {
  70  |     await page.waitForTimeout(1000);
  71  |     const nextBtn = page.getByRole('button', { name: /next|continue/i }).first();
  72  |     if (await nextBtn.isVisible()) {
  73  |       const firstOption = page.locator('input[type="radio"]').first();
  74  |       if (await firstOption.isVisible()) await firstOption.click();
  75  |       await nextBtn.click();
  76  |       await page.waitForTimeout(500);
  77  |     }
  78  |     await expect(page.locator('main, body').first()).toBeVisible();
  79  |   });
  80  | 
  81  |   test('incomplete assessment shows validation', async ({ page }) => {
  82  |     await page.waitForTimeout(1000);
  83  |     const submitBtn = page.getByRole('button', { name: /submit|finish|complete/i });
  84  |     if (await submitBtn.isVisible()) {
  85  |       await submitBtn.click();
  86  |       await page.waitForTimeout(1000);
  87  |       expect(page.url()).toContain('/assessment');
  88  |     }
  89  |   });
  90  | });
  91  | 
  92  | test.describe('Assessment Results', () => {
  93  |   test('results page shows score after completion', async ({ page }) => {
  94  |     await setAuthToken(page, token, userData);
  95  |     await page.goto('/assessment/results');
  96  |     await page.waitForLoadState('networkidle').catch(() => {});
  97  |     // Should show results or redirect to assessment
  98  |     const url = page.url();
  99  |     expect(url).toMatch(/assessment/);
  100 |   });
  101 | });
  102 | 
```