# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 04-doctors.spec.ts >> Doctor Listing Page >> category filter works
- Location: tests\e2e\04-doctors.spec.ts:36:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.selectOption: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('select').first()
    - locator resolved to <select class="hidden sm:block h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-600 text-slate-600 outline-none cursor-pointer hover:bg-white transition-colors">…</select>
  - attempting select option action
    2 × waiting for element to be visible and enabled
      - did not find some options
    - retrying select option action
    - waiting 20ms
    2 × waiting for element to be visible and enabled
      - did not find some options
    - retrying select option action
      - waiting 100ms
    54 × waiting for element to be visible and enabled
       - did not find some options
     - retrying select option action
       - waiting 500ms

```

# Test source

```ts
  1   | /**
  2   |  * E2E — Doctor Listing, Filters, Profile
  3   |  * Phase 3 UI/UX: doctor profile trustworthy lage, filters work, pagination
  4   |  */
  5   | 
  6   | import { test, expect } from '@playwright/test';
  7   | import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';
  8   | 
  9   | let user = testUser();
  10  | let token = '';
  11  | 
  12  | test.beforeAll(async () => {
  13  |   const result = await registerViaAPI(user.displayName, user.password);
  14  |   token = result.token;
  15  | });
  16  | 
  17  | test.afterAll(async () => {
  18  |   await deleteViaAPI(token);
  19  | });
  20  | 
  21  | test.describe('Doctor Listing Page', () => {
  22  |   test('doctors page loads publicly', async ({ page }) => {
  23  |     await page.goto('/doctors');
  24  |     await page.waitForLoadState('networkidle').catch(() => {});
  25  |     await expect(page.locator('main')).toBeVisible();
  26  |     expect(page.url()).toContain('/doctors');
  27  |   });
  28  | 
  29  |   test('search input is visible', async ({ page }) => {
  30  |     await page.goto('/doctors');
  31  |     await page.waitForLoadState('networkidle').catch(() => {});
  32  |     const searchInput = page.locator('input[placeholder*="search" i], input[placeholder*="name" i], input[placeholder*="specialization" i]').first();
  33  |     await expect(searchInput).toBeVisible({ timeout: 8000 });
  34  |   });
  35  | 
  36  |   test('category filter works', async ({ page }) => {
  37  |     await page.goto('/doctors');
  38  |     await page.waitForLoadState('networkidle').catch(() => {});
  39  |     const selects = page.locator('select');
  40  |     const count = await selects.count();
  41  |     if (count >= 1) {
  42  |       // Select by value instead of label to avoid locale issues
> 43  |       await selects.first().selectOption({ value: 'counselor' });
      |                             ^ Error: locator.selectOption: Test timeout of 30000ms exceeded.
  44  |       await page.waitForTimeout(1000);
  45  |       expect(page.url()).toContain('/doctors');
  46  |     }
  47  |   });
  48  | 
  49  |   test('language filter works', async ({ page }) => {
  50  |     await page.goto('/doctors');
  51  |     await page.waitForLoadState('networkidle').catch(() => {});
  52  |     const selects = page.locator('select');
  53  |     const count = await selects.count();
  54  |     if (count >= 2) {
  55  |       // Select by value instead of label
  56  |       await selects.nth(1).selectOption({ value: 'Hindi' });
  57  |       await page.waitForTimeout(1000);
  58  |       expect(page.url()).toContain('/doctors');
  59  |     }
  60  |   });
  61  | 
  62  |   test('doctor cards show verified badge', async ({ page }) => {
  63  |     await page.goto('/doctors');
  64  |     await page.waitForLoadState('networkidle').catch(() => {});
  65  |     await expect(page.locator('main')).toBeVisible();
  66  |   });
  67  | 
  68  |   test('doctor cards show fee and rating', async ({ page }) => {
  69  |     await page.goto('/doctors');
  70  |     await page.waitForLoadState('networkidle').catch(() => {});
  71  |     await expect(page.locator('main')).toBeVisible();
  72  |   });
  73  | 
  74  |   test('search with debounce — no crash on rapid typing', async ({ page }) => {
  75  |     await page.goto('/doctors');
  76  |     await page.waitForLoadState('networkidle').catch(() => {});
  77  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  78  |     if (await searchInput.isVisible()) {
  79  |       await searchInput.fill('a');
  80  |       await searchInput.fill('an');
  81  |       await searchInput.fill('anxiety');
  82  |       await page.waitForTimeout(600);
  83  |       await expect(page.locator('main')).toBeVisible();
  84  |     }
  85  |   });
  86  | 
  87  |   test('empty state shown when no results', async ({ page }) => {
  88  |     await page.goto('/doctors');
  89  |     await page.waitForLoadState('networkidle').catch(() => {});
  90  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  91  |     if (await searchInput.isVisible()) {
  92  |       await searchInput.fill('xyznonexistentdoctor999');
  93  |       await page.waitForTimeout(600);
  94  |       await expect(page.locator('main')).toBeVisible();
  95  |     }
  96  |   });
  97  | });
  98  | 
  99  | test.describe('Doctor Profile Page', () => {
  100 |   test('doctor profile page accessible', async ({ page }) => {
  101 |     await page.goto('/doctors');
  102 |     await page.waitForLoadState('networkidle').catch(() => {});
  103 |     const viewBtn = page.getByRole('link', { name: /view profile/i }).first();
  104 |     if (await viewBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  105 |       await viewBtn.click();
  106 |       await page.waitForLoadState('domcontentloaded');
  107 |       expect(page.url()).toMatch(/\/doctors\/[a-z0-9]+/);
  108 |     }
  109 |   });
  110 | 
  111 |   test('book button visible on doctor profile', async ({ page }) => {
  112 |     await page.goto('/doctors');
  113 |     await page.waitForLoadState('networkidle').catch(() => {});
  114 |     const viewBtn = page.getByRole('link', { name: /view profile/i }).first();
  115 |     if (await viewBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  116 |       await viewBtn.click();
  117 |       await page.waitForLoadState('domcontentloaded');
  118 |       const bookBtn = page.getByRole('link', { name: /book|schedule/i }).first();
  119 |       await expect(bookBtn).toBeVisible({ timeout: 5000 });
  120 |     }
  121 |   });
  122 | });
  123 | 
  124 | test.describe('Doctor Registration Page', () => {
  125 |   test('register as therapist page loads', async ({ page }) => {
  126 |     await page.goto('/doctors/register');
  127 |     await page.waitForLoadState('domcontentloaded');
  128 |     await expect(page.locator('main, body').first()).toBeVisible();
  129 |   });
  130 | });
  131 | 
```