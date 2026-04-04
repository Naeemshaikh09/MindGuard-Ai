# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 03-assessment.spec.ts >> Assessment Page >> assessment page loads with questions
- Location: tests\e2e\03-assessment.spec.ts:29:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('main')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('main')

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
  15  |   token = await registerViaAPI(user.displayName, user.password);
  16  |   userData = { id: 'test', displayName: user.displayName, avatar: '🦋' };
  17  | });
  18  | 
  19  | test.afterAll(async () => {
  20  |   await deleteViaAPI(token);
  21  | });
  22  | 
  23  | test.describe('Assessment Page', () => {
  24  |   test.beforeEach(async ({ page }) => {
  25  |     await setAuthToken(page, token, userData);
  26  |     await page.goto('/assessment');
  27  |   });
  28  | 
  29  |   test('assessment page loads with questions', async ({ page }) => {
  30  |     await page.waitForLoadState('networkidle').catch(() => {});
  31  |     // Should show assessment content
> 32  |     await expect(page.locator('main')).toBeVisible();
      |                                        ^ Error: expect(locator).toBeVisible() failed
  33  |     // Should not redirect to login
  34  |     expect(page.url()).toContain('/assessment');
  35  |   });
  36  | 
  37  |   test('PHQ-9 questions visible', async ({ page }) => {
  38  |     await page.waitForLoadState('networkidle').catch(() => {});
  39  |     // Look for PHQ-9 related content
  40  |     const hasAssessment = await page.getByText(/PHQ|interest|pleasure|depressed|hopeless/i).count() > 0;
  41  |     expect(hasAssessment).toBe(true);
  42  |   });
  43  | 
  44  |   test('answer options are clickable', async ({ page }) => {
  45  |     await page.waitForLoadState('networkidle').catch(() => {});
  46  |     // Find radio buttons or answer options
  47  |     const options = page.locator('input[type="radio"], button[role="radio"], [class*="option"], [class*="answer"]');
  48  |     const count = await options.count();
  49  |     if (count > 0) {
  50  |       await options.first().click();
  51  |       // Should be selected
  52  |       const isChecked = await options.first().isChecked().catch(() => true);
  53  |       expect(isChecked).toBe(true);
  54  |     }
  55  |   });
  56  | 
  57  |   test('progress indicator shows during assessment', async ({ page }) => {
  58  |     await page.waitForLoadState('networkidle').catch(() => {});
  59  |     // Progress bar or step counter
  60  |     const hasProgress = await page.locator('[class*="progress"], [role="progressbar"], [class*="step"]').count() > 0;
  61  |     expect(hasProgress).toBe(true);
  62  |   });
  63  | 
  64  |   test('back/next navigation works', async ({ page }) => {
  65  |     await page.waitForLoadState('networkidle').catch(() => {});
  66  |     const nextBtn = page.getByRole('button', { name: /next|continue/i }).first();
  67  |     if (await nextBtn.isVisible()) {
  68  |       // Answer first question
  69  |       const firstOption = page.locator('input[type="radio"]').first();
  70  |       if (await firstOption.isVisible()) await firstOption.click();
  71  |       await nextBtn.click();
  72  |       await page.waitForTimeout(500);
  73  |       // Back button should appear
  74  |       const backBtn = page.getByRole('button', { name: /back|previous/i });
  75  |       if (await backBtn.isVisible()) {
  76  |         await backBtn.click();
  77  |         // Should be back on first question
  78  |         await page.waitForTimeout(300);
  79  |       }
  80  |     }
  81  |   });
  82  | 
  83  |   test('incomplete assessment shows validation', async ({ page }) => {
  84  |     await page.waitForLoadState('networkidle').catch(() => {});
  85  |     // Try to submit without answering
  86  |     const submitBtn = page.getByRole('button', { name: /submit|finish|complete/i });
  87  |     if (await submitBtn.isVisible()) {
  88  |       await submitBtn.click();
  89  |       await page.waitForTimeout(1000);
  90  |       // Should show error or stay on same page
  91  |       expect(page.url()).toContain('/assessment');
  92  |     }
  93  |   });
  94  | });
  95  | 
  96  | test.describe('Assessment Results', () => {
  97  |   test('results page shows score after completion', async ({ page }) => {
  98  |     await setAuthToken(page, token, userData);
  99  |     await page.goto('/assessment/results');
  100 |     await page.waitForLoadState('networkidle').catch(() => {});
  101 |     // Should show results or redirect to assessment
  102 |     const url = page.url();
  103 |     expect(url).toMatch(/assessment/);
  104 |   });
  105 | });
  106 | 
```