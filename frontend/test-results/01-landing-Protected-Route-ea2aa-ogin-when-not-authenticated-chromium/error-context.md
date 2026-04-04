# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-landing.spec.ts >> Protected Routes Redirect >> /assessment redirects to login when not authenticated
- Location: tests\e2e\01-landing.spec.ts:94:9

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
  9   |     await page.goto('/');
  10  |     await page.waitForLoadState('domcontentloaded');
  11  |   });
  12  | 
  13  |   test('loads without errors', async ({ page }) => {
  14  |     await expect(page).toHaveTitle(/MindGuard/i);
  15  |     await expect(page.locator('body')).toBeVisible();
  16  |   });
  17  | 
  18  |   test('hero section visible with CTA buttons', async ({ page }) => {
  19  |     await page.waitForLoadState('networkidle').catch(() => {});
  20  |     await expect(page.locator('h1').first()).toBeVisible({ timeout: 8000 });
  21  |     const ctaLinks = page.getByRole('link').filter({ hasText: /start|get started|free|begin|screening/i });
  22  |     expect(await ctaLinks.count()).toBeGreaterThan(0);
  23  |   });
  24  | 
  25  |   test('stats row visible', async ({ page }) => {
  26  |     await page.waitForLoadState('networkidle').catch(() => {});
  27  |     const hasStats = await page.getByText(/10,000|10000|users|languages|anonymous|24\/7/i).count() > 0;
  28  |     expect(hasStats).toBe(true);
  29  |   });
  30  | 
  31  |   test('pricing section visible', async ({ page }) => {
  32  |     await page.waitForLoadState('networkidle').catch(() => {});
  33  |     await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  34  |     await page.waitForTimeout(500);
  35  |     const hasPricing = await page.getByText(/₹149|₹499|free|plus|care/i).count() > 0;
  36  |     expect(hasPricing).toBe(true);
  37  |   });
  38  | 
  39  |   test('footer has important links', async ({ page }) => {
  40  |     await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  41  |     await page.waitForTimeout(300);
  42  |     await expect(page.locator('footer').first()).toBeVisible({ timeout: 5000 });
  43  |   });
  44  | 
  45  |   test('no horizontal scroll on mobile', async ({ page }) => {
  46  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  47  |     const viewportWidth = page.viewportSize()?.width || 375;
  48  |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  49  |   });
  50  | 
  51  |   test('important CTAs visible above the fold', async ({ page }) => {
  52  |     await page.waitForLoadState('networkidle').catch(() => {});
  53  |     expect(await page.getByRole('link').count()).toBeGreaterThan(0);
  54  |   });
  55  | 
  56  |   test('navbar is visible and sticky', async ({ page }) => {
  57  |     const navbar = page.locator('header').first();
  58  |     await expect(navbar).toBeVisible({ timeout: 5000 });
  59  |     await page.evaluate(() => window.scrollTo(0, 500));
  60  |     await expect(navbar).toBeVisible();
  61  |   });
  62  | 
  63  |   test('dark mode toggle works', async ({ page }) => {
  64  |     await page.waitForLoadState('networkidle').catch(() => {});
  65  |     await page.keyboard.press('Escape');
  66  |     await page.waitForTimeout(200);
  67  |     const toggle = page.locator('button[aria-label*="mode" i], button[title*="mode" i]').first();
  68  |     if (await toggle.isVisible({ timeout: 3000 }).catch(() => false)) {
  69  |       await toggle.click({ force: true });
  70  |       await page.waitForTimeout(300);
  71  |     }
  72  |     await expect(page.locator('body')).toBeVisible();
  73  |   });
  74  | });
  75  | 
  76  | test.describe('Public Routes Accessible', () => {
  77  |   const PUBLIC_ROUTES = ['/login', '/onboarding', '/doctors', '/pricing', '/for-doctors', '/for-institutions'];
  78  | 
  79  |   for (const route of PUBLIC_ROUTES) {
  80  |     test(`${route} loads correctly`, async ({ page }) => {
  81  |       await page.goto(route);
  82  |       await page.waitForLoadState('domcontentloaded');
  83  |       await page.waitForTimeout(300);
  84  |       expect(page.url()).toContain(route.split('?')[0]);
  85  |       await expect(page.locator('body')).toBeVisible();
  86  |     });
  87  |   }
  88  | });
  89  | 
  90  | test.describe('Protected Routes Redirect', () => {
  91  |   const PROTECTED_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings'];
  92  | 
  93  |   for (const route of PROTECTED_ROUTES) {
  94  |     test(`${route} redirects to login when not authenticated`, async ({ page }) => {
  95  |       // Clear storage before page loads
  96  |       await page.addInitScript(() => {
  97  |         try { localStorage.clear(); } catch(e) {}
  98  |         try { sessionStorage.clear(); } catch(e) {}
  99  |       });
  100 |       await page.goto(route, { timeout: 20000, waitUntil: 'domcontentloaded' });
  101 |       // AuthGuard uses window.location.href — wait for React hydration + useEffect
  102 |       await page.waitForURL(/login|onboarding/, { timeout: 8000 }).catch(() => {});
  103 |       // Extra polling in case waitForURL missed it
  104 |       for (let i = 0; i < 20; i++) {
  105 |         if (page.url().match(/login|onboarding/)) break;
  106 |         await page.waitForTimeout(400);
  107 |       }
  108 |       const url = page.url();
> 109 |       expect(url.includes('/login') || url.includes('/onboarding')).toBe(true);
      |                                                                     ^ Error: expect(received).toBe(expected) // Object.is equality
  110 |     });
  111 |   }
  112 | });
  113 | 
```