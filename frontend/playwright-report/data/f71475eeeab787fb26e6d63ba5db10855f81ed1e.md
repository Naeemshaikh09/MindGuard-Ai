# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-landing.spec.ts >> Protected Routes Redirect >> /assessment redirects to login when not authenticated
- Location: tests\e2e\01-landing.spec.ts:111:9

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
  17  |     page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  18  |     await page.waitForLoadState('networkidle').catch(() => {});
  19  |     expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  20  |   });
  21  | 
  22  |   test('hero section visible with CTA buttons', async ({ page }) => {
  23  |     // Headline visible
  24  |     await expect(page.locator('h1').first()).toBeVisible();
  25  |     // Primary CTA
  26  |     const startBtn = page.getByRole('link', { name: /start free|get started|begin/i }).first();
  27  |     await expect(startBtn).toBeVisible();
  28  |     // Secondary CTA
  29  |     const screeningBtn = page.getByRole('link', { name: /screening|assessment/i }).first();
  30  |     await expect(screeningBtn).toBeVisible();
  31  |   });
  32  | 
  33  |   test('stats row visible (10,000+ users, 8 languages, etc)', async ({ page }) => {
  34  |     await expect(page.getByText(/10,000/)).toBeVisible();
  35  |     await expect(page.getByText(/8/)).toBeVisible();
  36  |     await expect(page.getByText(/anonymous/i)).toBeVisible();
  37  |   });
  38  | 
  39  |   test('pricing section visible', async ({ page }) => {
  40  |     await page.locator('#pricing').scrollIntoViewIfNeeded().catch(() => {});
  41  |     await expect(page.getByText(/free/i).first()).toBeVisible();
  42  |     await expect(page.getByText(/₹149/)).toBeVisible();
  43  |     await expect(page.getByText(/₹499/)).toBeVisible();
  44  |   });
  45  | 
  46  |   test('footer has important links', async ({ page }) => {
  47  |     await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  48  |     await expect(page.getByRole('link', { name: /therapist/i }).last()).toBeVisible();
  49  |     await expect(page.getByRole('link', { name: /pricing/i }).last()).toBeVisible();
  50  |   });
  51  | 
  52  |   test('no horizontal scroll on mobile', async ({ page }) => {
  53  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  54  |     const viewportWidth = page.viewportSize()?.width || 375;
  55  |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 5); // 5px tolerance
  56  |   });
  57  | 
  58  |   test('important CTAs visible above the fold', async ({ page }) => {
  59  |     const viewportHeight = page.viewportSize()?.height || 800;
  60  |     const ctaBox = await page.getByRole('link', { name: /start free|get started/i }).first().boundingBox();
  61  |     if (ctaBox) {
  62  |       expect(ctaBox.y).toBeLessThan(viewportHeight);
  63  |     }
  64  |   });
  65  | 
  66  |   test('navbar is visible and sticky', async ({ page }) => {
  67  |     const navbar = page.locator('header').first();
  68  |     await expect(navbar).toBeVisible();
  69  |     // Scroll down and check navbar still visible
  70  |     await page.evaluate(() => window.scrollTo(0, 500));
  71  |     await expect(navbar).toBeVisible();
  72  |   });
  73  | 
  74  |   test('dark mode toggle works', async ({ page }) => {
  75  |     const toggle = page.locator('button[aria-label*="mode"], button[title*="mode"]').first();
  76  |     if (await toggle.isVisible()) {
  77  |       await toggle.click();
  78  |       // Check dark class applied
  79  |       const html = page.locator('html');
  80  |       await expect(html).toHaveClass(/dark/);
  81  |     }
  82  |   });
  83  | });
  84  | 
  85  | test.describe('Public Routes Accessible', () => {
  86  |   const PUBLIC_ROUTES = [
  87  |     { path: '/login', title: /sign in|login|welcome back/i },
  88  |     { path: '/onboarding', title: /welcome|onboarding|mindguard/i },
  89  |     { path: '/doctors', title: /therapist|doctor|professional/i },
  90  |     { path: '/pricing', title: /pricing|plan/i },
  91  |     { path: '/for-doctors', title: /doctor|therapist/i },
  92  |     { path: '/for-institutions', title: /institution|organization/i },
  93  |   ];
  94  | 
  95  |   for (const route of PUBLIC_ROUTES) {
  96  |     test(`${route.path} loads correctly`, async ({ page }) => {
  97  |       await page.goto(route.path);
  98  |       await page.waitForLoadState('domcontentloaded');
  99  |       // Should not redirect to login
  100 |       expect(page.url()).toContain(route.path);
  101 |       // Should have some content
  102 |       await expect(page.locator('main, [role="main"], body').first()).toBeVisible();
  103 |     });
  104 |   }
  105 | });
  106 | 
  107 | test.describe('Protected Routes Redirect', () => {
  108 |   const PROTECTED_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings'];
  109 | 
  110 |   for (const route of PROTECTED_ROUTES) {
  111 |     test(`${route} redirects to login when not authenticated`, async ({ page }) => {
  112 |       await page.goto(route);
  113 |       await page.waitForURL(/login|onboarding/, { timeout: 8000 }).catch(() => {});
  114 |       // Should be on login or onboarding page
  115 |       const url = page.url();
  116 |       const isRedirected = url.includes('/login') || url.includes('/onboarding');
> 117 |       expect(isRedirected).toBe(true);
      |                            ^ Error: expect(received).toBe(expected) // Object.is equality
  118 |     });
  119 |   }
  120 | });
  121 | 
```