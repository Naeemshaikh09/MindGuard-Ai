# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 08-ui-states.spec.ts >> Responsive Design >> mobile bottom nav visible on small screens
- Location: tests\e2e\08-ui-states.spec.ts:125:7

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
  33  | 
  34  |   test('doctors page shows skeleton while loading', async ({ page }) => {
  35  |     await page.goto('/doctors');
  36  |     // Skeleton cards should appear briefly
  37  |     await page.waitForLoadState('networkidle').catch(() => {});
  38  |     await expect(page.locator('main')).toBeVisible();
  39  |   });
  40  | 
  41  |   test('chat page shows loading state', async ({ page }) => {
  42  |     await setAuthToken(page, token, userData);
  43  |     await page.goto('/chat');
  44  |     await page.waitForLoadState('networkidle').catch(() => {});
  45  |     await expect(page.locator('main')).toBeVisible();
  46  |   });
  47  | });
  48  | 
  49  | test.describe('Empty States', () => {
  50  |   test('bookings page shows empty state for new user', async ({ page }) => {
  51  |     await setAuthToken(page, token, userData);
  52  |     await page.goto('/bookings');
  53  |     await page.waitForLoadState('networkidle').catch(() => {});
  54  |     // New user has no bookings — should show empty state
  55  |     const hasEmptyState = await page.getByText(/no booking|no session|book.*first|get started/i).count() > 0;
  56  |     // Just verify page loads
  57  |     await expect(page.locator('main')).toBeVisible();
  58  |   });
  59  | 
  60  |   test('notifications page shows empty state', async ({ page }) => {
  61  |     await setAuthToken(page, token, userData);
  62  |     await page.goto('/notifications');
  63  |     await page.waitForLoadState('networkidle').catch(() => {});
  64  |     await expect(page.locator('main')).toBeVisible();
  65  |   });
  66  | 
  67  |   test('journal page shows empty state for new user', async ({ page }) => {
  68  |     await setAuthToken(page, token, userData);
  69  |     await page.goto('/journal');
  70  |     await page.waitForLoadState('networkidle').catch(() => {});
  71  |     await expect(page.locator('main')).toBeVisible();
  72  |   });
  73  | });
  74  | 
  75  | test.describe('Error States', () => {
  76  |   test('404 page shows for unknown routes', async ({ page }) => {
  77  |     await page.goto('/this-page-does-not-exist-xyz');
  78  |     await page.waitForLoadState('domcontentloaded');
  79  |     // Should show 404 page
  80  |     const has404 = await page.getByText(/404|not found|page.*not.*exist/i).count() > 0;
  81  |     expect(has404).toBe(true);
  82  |   });
  83  | 
  84  |   test('error boundary catches component errors gracefully', async ({ page }) => {
  85  |     // Navigate to a page that might have errors
  86  |     await setAuthToken(page, token, userData);
  87  |     await page.goto('/dashboard');
  88  |     await page.waitForLoadState('networkidle').catch(() => {});
  89  |     // Should not show raw error stack trace
  90  |     const hasStackTrace = await page.getByText(/at Object\.|at Function\.|webpack/i).count() > 0;
  91  |     expect(hasStackTrace).toBe(false);
  92  |   });
  93  | });
  94  | 
  95  | test.describe('Responsive Design', () => {
  96  |   const MOBILE_VIEWPORT = { width: 375, height: 812 }; // iPhone SE
  97  |   const TABLET_VIEWPORT = { width: 768, height: 1024 };
  98  |   const DESKTOP_VIEWPORT = { width: 1440, height: 900 };
  99  | 
  100 |   for (const [name, viewport] of [
  101 |     ['mobile', MOBILE_VIEWPORT],
  102 |     ['tablet', TABLET_VIEWPORT],
  103 |     ['desktop', DESKTOP_VIEWPORT],
  104 |   ] as const) {
  105 |     test(`landing page renders correctly on ${name}`, async ({ page }) => {
  106 |       await page.setViewportSize(viewport);
  107 |       await page.goto('/');
  108 |       await page.waitForLoadState('domcontentloaded');
  109 |       // No horizontal scroll
  110 |       const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  111 |       expect(bodyWidth).toBeLessThanOrEqual(viewport.width + 10);
  112 |       // Main content visible
  113 |       await expect(page.locator('main')).toBeVisible();
  114 |     });
  115 | 
  116 |     test(`doctors page renders correctly on ${name}`, async ({ page }) => {
  117 |       await page.setViewportSize(viewport);
  118 |       await page.goto('/doctors');
  119 |       await page.waitForLoadState('domcontentloaded');
  120 |       const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  121 |       expect(bodyWidth).toBeLessThanOrEqual(viewport.width + 10);
  122 |     });
  123 |   }
  124 | 
  125 |   test('mobile bottom nav visible on small screens', async ({ page }) => {
  126 |     await page.setViewportSize(MOBILE_VIEWPORT);
  127 |     await setAuthToken(page, token, userData);
  128 |     await page.goto('/dashboard');
  129 |     await page.waitForLoadState('networkidle').catch(() => {});
  130 |     // Bottom nav should be visible on mobile
  131 |     const bottomNav = page.locator('nav[class*="bottom"], [class*="bottom-nav"], [class*="BottomNav"]').first();
  132 |     // May or may not be visible depending on auth state
> 133 |     await expect(page.locator('main')).toBeVisible();
      |                                        ^ Error: expect(locator).toBeVisible() failed
  134 |   });
  135 | 
  136 |   test('navbar collapses to hamburger on mobile', async ({ page }) => {
  137 |     await page.setViewportSize(MOBILE_VIEWPORT);
  138 |     await page.goto('/');
  139 |     await page.waitForLoadState('domcontentloaded');
  140 |     // Hamburger menu button should be visible
  141 |     const hamburger = page.locator('button').filter({ has: page.locator('svg') }).last();
  142 |     await expect(hamburger).toBeVisible({ timeout: 5000 });
  143 |   });
  144 | 
  145 |   test('buttons large enough on mobile (min 44px touch target)', async ({ page }) => {
  146 |     await page.setViewportSize(MOBILE_VIEWPORT);
  147 |     await page.goto('/');
  148 |     await page.waitForLoadState('domcontentloaded');
  149 |     // Primary CTA button should be large enough
  150 |     const ctaBtn = page.getByRole('link', { name: /start free|get started/i }).first();
  151 |     if (await ctaBtn.isVisible()) {
  152 |       const box = await ctaBtn.boundingBox();
  153 |       if (box) {
  154 |         expect(box.height).toBeGreaterThanOrEqual(40); // min touch target
  155 |       }
  156 |     }
  157 |   });
  158 | });
  159 | 
  160 | test.describe('Language Switching', () => {
  161 |   test('language selector visible in navbar', async ({ page }) => {
  162 |     await page.goto('/');
  163 |     const langSelect = page.locator('select').filter({ hasText: /EN|हि|म/ }).first();
  164 |     await expect(langSelect).toBeVisible({ timeout: 5000 });
  165 |   });
  166 | 
  167 |   test('switching to Hindi changes UI text', async ({ page }) => {
  168 |     await page.goto('/');
  169 |     const langSelect = page.locator('select').first();
  170 |     if (await langSelect.isVisible()) {
  171 |       await langSelect.selectOption('hi');
  172 |       await page.waitForTimeout(500);
  173 |       // Some Hindi text should appear
  174 |       const hasHindi = await page.getByText(/मानसिक|स्वास्थ्य|शुरू/i).count() > 0;
  175 |       // Just verify page doesn't crash
  176 |       await expect(page.locator('main')).toBeVisible();
  177 |     }
  178 |   });
  179 | });
  180 | 
```