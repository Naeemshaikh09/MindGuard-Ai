# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-landing.spec.ts >> Protected Routes Redirect >> /chat redirects to login when not authenticated
- Location: tests\e2e\01-landing.spec.ts:119:9

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - paragraph [ref=e5]: Loading...
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e11] [cursor=pointer]:
    - img [ref=e12]
```

# Test source

```ts
  33  |     expect(hasStats).toBe(true);
  34  |   });
  35  | 
  36  |   test('pricing section visible', async ({ page }) => {
  37  |     await page.waitForLoadState('networkidle').catch(() => {});
  38  |     // Scroll to pricing
  39  |     await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  40  |     await page.waitForTimeout(500);
  41  |     const hasPricing = await page.getByText(/₹149|₹499|free|plus|care/i).count() > 0;
  42  |     expect(hasPricing).toBe(true);
  43  |   });
  44  | 
  45  |   test('footer has important links', async ({ page }) => {
  46  |     await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  47  |     await page.waitForTimeout(300);
  48  |     const footer = page.locator('footer').first();
  49  |     await expect(footer).toBeVisible({ timeout: 5000 });
  50  |   });
  51  | 
  52  |   test('no horizontal scroll on mobile', async ({ page }) => {
  53  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  54  |     const viewportWidth = page.viewportSize()?.width || 375;
  55  |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  56  |   });
  57  | 
  58  |   test('important CTAs visible above the fold', async ({ page }) => {
  59  |     await page.waitForLoadState('networkidle').catch(() => {});
  60  |     const viewportHeight = page.viewportSize()?.height || 800;
  61  |     // At least one link should be in the viewport
  62  |     const links = page.getByRole('link');
  63  |     const count = await links.count();
  64  |     expect(count).toBeGreaterThan(0);
  65  |   });
  66  | 
  67  |   test('navbar is visible and sticky', async ({ page }) => {
  68  |     const navbar = page.locator('header').first();
  69  |     await expect(navbar).toBeVisible({ timeout: 5000 });
  70  |     await page.evaluate(() => window.scrollTo(0, 500));
  71  |     await expect(navbar).toBeVisible();
  72  |   });
  73  | 
  74  |   test('dark mode toggle works', async ({ page }) => {
  75  |     // Dismiss any overlay first (LanguageSelector modal may be blocking)
  76  |     await page.waitForLoadState('networkidle').catch(() => {});
  77  |     await page.waitForTimeout(500);
  78  |     // Close any modal by pressing Escape
  79  |     await page.keyboard.press('Escape');
  80  |     await page.waitForTimeout(200);
  81  | 
  82  |     const toggle = page.locator('button[aria-label*="mode" i], button[title*="mode" i]').first();
  83  |     if (await toggle.isVisible({ timeout: 3000 }).catch(() => false)) {
  84  |       // Force click to bypass overlay
  85  |       await toggle.click({ force: true });
  86  |       await page.waitForTimeout(300);
  87  |       await expect(page.locator('body')).toBeVisible();
  88  |     }
  89  |   });
  90  | });
  91  | 
  92  | test.describe('Public Routes Accessible', () => {
  93  |   const PUBLIC_ROUTES = [
  94  |     '/login',
  95  |     '/onboarding',
  96  |     '/doctors',
  97  |     '/pricing',
  98  |     '/for-doctors',
  99  |     '/for-institutions',
  100 |   ];
  101 | 
  102 |   for (const route of PUBLIC_ROUTES) {
  103 |     test(`${route} loads correctly`, async ({ page }) => {
  104 |       await page.goto(route);
  105 |       await page.waitForLoadState('domcontentloaded');
  106 |       await page.waitForTimeout(300);
  107 |       // Should not redirect away
  108 |       expect(page.url()).toContain(route.split('?')[0]);
  109 |       // Use html instead of body — body can be hidden during page transitions
  110 |       await expect(page.locator('html')).toBeVisible();
  111 |     });
  112 |   }
  113 | });
  114 | 
  115 | test.describe('Protected Routes Redirect', () => {
  116 |   const PROTECTED_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings'];
  117 | 
  118 |   for (const route of PROTECTED_ROUTES) {
  119 |     test(`${route} redirects to login when not authenticated`, async ({ page }) => {
  120 |       // Use addInitScript to clear storage BEFORE page loads (avoids SecurityError on about:blank)
  121 |       await page.addInitScript(() => {
  122 |         try { localStorage.clear(); } catch(e) {}
  123 |         try { sessionStorage.clear(); } catch(e) {}
  124 |       });
  125 |       // Navigate to login first to warm up the Next.js router, then go to protected route
  126 |       await page.goto('/login', { waitUntil: 'domcontentloaded' });
  127 |       await page.goto(route, { timeout: 15000, waitUntil: 'domcontentloaded' });
  128 |       // AuthGuard has 50ms delay before redirect — wait longer
  129 |       await page.waitForTimeout(3000);
  130 |       await page.waitForURL(/login|onboarding/, { timeout: 15000 }).catch(() => {});
  131 |       const url = page.url();
  132 |       const isRedirected = url.includes('/login') || url.includes('/onboarding');
> 133 |       expect(isRedirected).toBe(true);
      |                            ^ Error: expect(received).toBe(expected) // Object.is equality
  134 |     });
  135 |   }
  136 | });
  137 | 
```