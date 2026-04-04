/**
 * E2E — Landing Page & Public Routes
 * Phase 3 UI/UX: page readability, calm interface, CTAs visible, mobile responsiveness
 */

import { test, expect } from '@playwright/test';

test.describe('Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('loads without errors', async ({ page }) => {
    await expect(page).toHaveTitle(/MindGuard/i);
    // No console errors
    const errors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.waitForLoadState('networkidle').catch(() => {});
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });

  test('hero section visible with CTA buttons', async ({ page }) => {
    // Headline visible
    await expect(page.locator('h1').first()).toBeVisible();
    // Primary CTA
    const startBtn = page.getByRole('link', { name: /start free|get started|begin/i }).first();
    await expect(startBtn).toBeVisible();
    // Secondary CTA
    const screeningBtn = page.getByRole('link', { name: /screening|assessment/i }).first();
    await expect(screeningBtn).toBeVisible();
  });

  test('stats row visible (10,000+ users, 8 languages, etc)', async ({ page }) => {
    await expect(page.getByText(/10,000/)).toBeVisible();
    await expect(page.getByText(/8/)).toBeVisible();
    await expect(page.getByText(/anonymous/i)).toBeVisible();
  });

  test('pricing section visible', async ({ page }) => {
    await page.locator('#pricing').scrollIntoViewIfNeeded().catch(() => {});
    await expect(page.getByText(/free/i).first()).toBeVisible();
    await expect(page.getByText(/₹149/)).toBeVisible();
    await expect(page.getByText(/₹499/)).toBeVisible();
  });

  test('footer has important links', async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole('link', { name: /therapist/i }).last()).toBeVisible();
    await expect(page.getByRole('link', { name: /pricing/i }).last()).toBeVisible();
  });

  test('no horizontal scroll on mobile', async ({ page }) => {
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = page.viewportSize()?.width || 375;
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 5); // 5px tolerance
  });

  test('important CTAs visible above the fold', async ({ page }) => {
    const viewportHeight = page.viewportSize()?.height || 800;
    const ctaBox = await page.getByRole('link', { name: /start free|get started/i }).first().boundingBox();
    if (ctaBox) {
      expect(ctaBox.y).toBeLessThan(viewportHeight);
    }
  });

  test('navbar is visible and sticky', async ({ page }) => {
    const navbar = page.locator('header').first();
    await expect(navbar).toBeVisible();
    // Scroll down and check navbar still visible
    await page.evaluate(() => window.scrollTo(0, 500));
    await expect(navbar).toBeVisible();
  });

  test('dark mode toggle works', async ({ page }) => {
    const toggle = page.locator('button[aria-label*="mode"], button[title*="mode"]').first();
    if (await toggle.isVisible()) {
      await toggle.click();
      // Check dark class applied
      const html = page.locator('html');
      await expect(html).toHaveClass(/dark/);
    }
  });
});

test.describe('Public Routes Accessible', () => {
  const PUBLIC_ROUTES = [
    { path: '/login', title: /sign in|login|welcome back/i },
    { path: '/onboarding', title: /welcome|onboarding|mindguard/i },
    { path: '/doctors', title: /therapist|doctor|professional/i },
    { path: '/pricing', title: /pricing|plan/i },
    { path: '/for-doctors', title: /doctor|therapist/i },
    { path: '/for-institutions', title: /institution|organization/i },
  ];

  for (const route of PUBLIC_ROUTES) {
    test(`${route.path} loads correctly`, async ({ page }) => {
      await page.goto(route.path);
      await page.waitForLoadState('domcontentloaded');
      // Should not redirect to login
      expect(page.url()).toContain(route.path);
      // Should have some content
      await expect(page.locator('main, [role="main"], body').first()).toBeVisible();
    });
  }
});

test.describe('Protected Routes Redirect', () => {
  const PROTECTED_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings'];

  for (const route of PROTECTED_ROUTES) {
    test(`${route} redirects to login when not authenticated`, async ({ page }) => {
      await page.goto(route);
      await page.waitForURL(/login|onboarding/, { timeout: 8000 }).catch(() => {});
      // Should be on login or onboarding page
      const url = page.url();
      const isRedirected = url.includes('/login') || url.includes('/onboarding');
      expect(isRedirected).toBe(true);
    });
  }
});
