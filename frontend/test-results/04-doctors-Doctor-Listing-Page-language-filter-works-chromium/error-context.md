# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 04-doctors.spec.ts >> Doctor Listing Page >> language filter works
- Location: tests\e2e\04-doctors.spec.ts:48:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.selectOption: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('select').nth(1)
    - locator resolved to <select class="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-primary transition-colors">…</select>
  - attempting select option action
    2 × waiting for element to be visible and enabled
      - did not find some options
    - retrying select option action
    - waiting 20ms
    2 × waiting for element to be visible and enabled
      - did not find some options
    - retrying select option action
      - waiting 100ms
    53 × waiting for element to be visible and enabled
       - did not find some options
     - retrying select option action
       - waiting 500ms

```

# Test source

```ts
  1   | /**
  2   |  * E2E — Doctor Listing, Filters, Profile
  3   |  * Phase 3 UI/UX: doctor profile trustworthy lage, filters work, pagination
  4   |  * Phase 2 Functional: verified badge visible, filters work
  5   |  */
  6   | 
  7   | import { test, expect } from '@playwright/test';
  8   | import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';
  9   | 
  10  | let user = testUser();
  11  | let token = '';
  12  | 
  13  | test.beforeAll(async () => {
  14  |   token = await registerViaAPI(user.displayName, user.password);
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
  32  |     const searchInput = page.locator('input[placeholder*="search" i], input[placeholder*="name" i]');
  33  |     await expect(searchInput.first()).toBeVisible({ timeout: 5000 });
  34  |   });
  35  | 
  36  |   test('category filter works', async ({ page }) => {
  37  |     await page.goto('/doctors');
  38  |     await page.waitForLoadState('networkidle').catch(() => {});
  39  |     const categorySelect = page.locator('select').first();
  40  |     if (await categorySelect.isVisible()) {
  41  |       await categorySelect.selectOption({ label: 'Counselor' });
  42  |       await page.waitForTimeout(1000);
  43  |       // Should still show doctors page
  44  |       expect(page.url()).toContain('/doctors');
  45  |     }
  46  |   });
  47  | 
  48  |   test('language filter works', async ({ page }) => {
  49  |     await page.goto('/doctors');
  50  |     await page.waitForLoadState('networkidle').catch(() => {});
  51  |     const selects = page.locator('select');
  52  |     const count = await selects.count();
  53  |     if (count >= 2) {
> 54  |       await selects.nth(1).selectOption({ label: 'Hindi' });
      |                            ^ Error: locator.selectOption: Test timeout of 30000ms exceeded.
  55  |       await page.waitForTimeout(1000);
  56  |       expect(page.url()).toContain('/doctors');
  57  |     }
  58  |   });
  59  | 
  60  |   test('doctor cards show verified badge', async ({ page }) => {
  61  |     await page.goto('/doctors');
  62  |     await page.waitForLoadState('networkidle').catch(() => {});
  63  |     // Verified badge (checkmark icon or "Verified" text)
  64  |     const verifiedBadge = page.locator('[class*="verified"], svg[class*="emerald"], [class*="check"]');
  65  |     // May or may not have doctors — just check page doesn't crash
  66  |     await expect(page.locator('main')).toBeVisible();
  67  |   });
  68  | 
  69  |   test('doctor cards show fee and rating', async ({ page }) => {
  70  |     await page.goto('/doctors');
  71  |     await page.waitForLoadState('networkidle').catch(() => {});
  72  |     // Check for rupee symbol (fee) and star (rating)
  73  |     const hasFee = await page.getByText(/₹/).count() > 0;
  74  |     // Fee should be visible if doctors exist
  75  |     await expect(page.locator('main')).toBeVisible();
  76  |   });
  77  | 
  78  |   test('search with debounce — no crash on rapid typing', async ({ page }) => {
  79  |     await page.goto('/doctors');
  80  |     await page.waitForLoadState('networkidle').catch(() => {});
  81  |     const searchInput = page.locator('input[placeholder*="search" i], input[placeholder*="name" i]').first();
  82  |     if (await searchInput.isVisible()) {
  83  |       // Rapid typing
  84  |       await searchInput.fill('a');
  85  |       await searchInput.fill('an');
  86  |       await searchInput.fill('anxiety');
  87  |       await page.waitForTimeout(600); // debounce
  88  |       // Should not crash
  89  |       await expect(page.locator('main')).toBeVisible();
  90  |     }
  91  |   });
  92  | 
  93  |   test('empty state shown when no results', async ({ page }) => {
  94  |     await page.goto('/doctors');
  95  |     await page.waitForLoadState('networkidle').catch(() => {});
  96  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  97  |     if (await searchInput.isVisible()) {
  98  |       await searchInput.fill('xyznonexistentdoctor999');
  99  |       await page.waitForTimeout(600);
  100 |       // Should show empty state or 0 results
  101 |       const hasEmpty = await page.getByText(/no.*found|0.*professional|no doctor/i).count() > 0;
  102 |       // Just verify page doesn't crash
  103 |       await expect(page.locator('main')).toBeVisible();
  104 |     }
  105 |   });
  106 | });
  107 | 
  108 | test.describe('Doctor Profile Page', () => {
  109 |   test('doctor profile page accessible', async ({ page }) => {
  110 |     // Navigate to doctors list first
  111 |     await page.goto('/doctors');
  112 |     await page.waitForLoadState('networkidle').catch(() => {});
  113 | 
  114 |     // Click first doctor's "View Profile" button
  115 |     const viewBtn = page.getByRole('link', { name: /view profile/i }).first();
  116 |     if (await viewBtn.isVisible({ timeout: 3000 })) {
  117 |       await viewBtn.click();
  118 |       await page.waitForLoadState('domcontentloaded');
  119 |       // Should be on doctor profile page
  120 |       expect(page.url()).toMatch(/\/doctors\/[a-z0-9]+/);
  121 |     }
  122 |   });
  123 | 
  124 |   test('book button visible on doctor profile', async ({ page }) => {
  125 |     await page.goto('/doctors');
  126 |     await page.waitForLoadState('networkidle').catch(() => {});
  127 |     const viewBtn = page.getByRole('link', { name: /view profile/i }).first();
  128 |     if (await viewBtn.isVisible({ timeout: 3000 })) {
  129 |       await viewBtn.click();
  130 |       await page.waitForLoadState('domcontentloaded');
  131 |       const bookBtn = page.getByRole('link', { name: /book|schedule/i }).first();
  132 |       await expect(bookBtn).toBeVisible({ timeout: 5000 });
  133 |     }
  134 |   });
  135 | });
  136 | 
  137 | test.describe('Doctor Registration Page', () => {
  138 |   test('register as therapist page loads', async ({ page }) => {
  139 |     await page.goto('/doctors/register');
  140 |     await page.waitForLoadState('domcontentloaded');
  141 |     await expect(page.locator('main')).toBeVisible();
  142 |     // Should have a form
  143 |     await expect(page.locator('form, input').first()).toBeVisible({ timeout: 5000 });
  144 |   });
  145 | });
  146 | 
```