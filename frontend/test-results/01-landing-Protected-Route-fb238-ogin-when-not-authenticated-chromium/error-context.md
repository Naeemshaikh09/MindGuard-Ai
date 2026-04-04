# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-landing.spec.ts >> Protected Routes Redirect >> /chat redirects to login when not authenticated
- Location: tests\e2e\01-landing.spec.ts:117:9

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
  27  |   });
  28  | 
  29  |   test('stats row visible', async ({ page }) => {
  30  |     await page.waitForLoadState('networkidle').catch(() => {});
  31  |     // Stats section — look for numbers
  32  |     const hasStats = await page.getByText(/10,000|10000|users|languages|anonymous|24\/7/i).count() > 0;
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
  75  |     // Find dark mode toggle button
  76  |     const toggle = page.locator('button[aria-label*="mode" i], button[title*="mode" i]').first();
  77  |     if (await toggle.isVisible({ timeout: 3000 }).catch(() => false)) {
  78  |       await toggle.click();
  79  |       await page.waitForTimeout(300);
  80  |       // Check dark class or CSS variable changed
  81  |       const html = page.locator('html');
  82  |       const className = await html.getAttribute('class') || '';
  83  |       const style = await html.getAttribute('style') || '';
  84  |       // Either dark class or color-scheme changed
  85  |       const isDark = className.includes('dark') || style.includes('dark');
  86  |       // Just verify no crash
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
  106 |       // Should not redirect away
  107 |       expect(page.url()).toContain(route.split('?')[0]);
  108 |       await expect(page.locator('body')).toBeVisible();
  109 |     });
  110 |   }
  111 | });
  112 | 
  113 | test.describe('Protected Routes Redirect', () => {
  114 |   const PROTECTED_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings'];
  115 | 
  116 |   for (const route of PROTECTED_ROUTES) {
  117 |     test(`${route} redirects to login when not authenticated`, async ({ page }) => {
  118 |       // Clear storage
  119 |       await page.addInitScript(() => {
  120 |         localStorage.clear();
  121 |         sessionStorage.clear();
  122 |       });
  123 |       await page.goto(route, { timeout: 15000 });
  124 |       await page.waitForURL(/login|onboarding/, { timeout: 10000 }).catch(() => {});
  125 |       const url = page.url();
  126 |       const isRedirected = url.includes('/login') || url.includes('/onboarding');
> 127 |       expect(isRedirected).toBe(true);
      |                            ^ Error: expect(received).toBe(expected) // Object.is equality
  128 |     });
  129 |   }
  130 | });
  131 | 
```