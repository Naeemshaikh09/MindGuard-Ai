# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-landing.spec.ts >> Public Routes Accessible >> /onboarding loads correctly
- Location: tests\e2e\01-landing.spec.ts:103:9

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('body')
Expected: visible
Received: hidden
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('body')
    8 × locator resolved to <body>…</body>
      - unexpected value "hidden"

```

# Page snapshot

```yaml
- generic [active]:
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e6] [cursor=pointer]:
    - img [ref=e7]
```

# Test source

```ts
  8   | test.describe('Landing Page', () => {
  9   |   test.beforeEach(async ({ page }) => {
  10  |     await page.goto('/');
  11  |     await page.waitForLoadState('domcontentloaded');
  12  |   });
  13  | 
  14  |   test('loads without errors', async ({ page }) => {
  15  |     await expect(page).toHaveTitle(/MindGuard/i);
  16  |     await expect(page.locator('main, body').first()).toBeVisible();
  17  |   });
  18  | 
  19  |   test('hero section visible with CTA buttons', async ({ page }) => {
  20  |     await page.waitForLoadState('networkidle').catch(() => {});
  21  |     // Headline visible
  22  |     await expect(page.locator('h1').first()).toBeVisible({ timeout: 8000 });
  23  |     // Any primary CTA link
  24  |     const ctaLinks = page.getByRole('link').filter({ hasText: /start|get started|free|begin|screening/i });
  25  |     const count = await ctaLinks.count();
  26  |     expect(count).toBeGreaterThan(0);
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
  106 |       // Should not redirect away
  107 |       expect(page.url()).toContain(route.split('?')[0]);
> 108 |       await expect(page.locator('body')).toBeVisible();
      |                                          ^ Error: expect(locator).toBeVisible() failed
  109 |     });
  110 |   }
  111 | });
  112 | 
  113 | test.describe('Protected Routes Redirect', () => {
  114 |   const PROTECTED_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings'];
  115 | 
  116 |   for (const route of PROTECTED_ROUTES) {
  117 |     test(`${route} redirects to login when not authenticated`, async ({ page }) => {
  118 |       // Go to blank page first, then clear storage via evaluate
  119 |       await page.goto('about:blank');
  120 |       await page.evaluate(() => {
  121 |         try { localStorage.clear(); } catch(e) {}
  122 |         try { sessionStorage.clear(); } catch(e) {}
  123 |       });
  124 |       await page.goto(route, { timeout: 15000, waitUntil: 'domcontentloaded' });
  125 |       // AuthGuard has 50ms delay before redirect — wait for it
  126 |       await page.waitForTimeout(1000);
  127 |       await page.waitForURL(/login|onboarding/, { timeout: 12000 }).catch(() => {});
  128 |       const url = page.url();
  129 |       const isRedirected = url.includes('/login') || url.includes('/onboarding');
  130 |       expect(isRedirected).toBe(true);
  131 |     });
  132 |   }
  133 | });
  134 | 
```