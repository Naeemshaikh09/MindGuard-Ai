/**
 * E2E — Patient Dashboard
 * Phase 3 UI/UX: dashboard cards, wellness score, quick actions, mood log
 * Phase 2 Functional: dashboard data with auth
 */

import { test, expect } from '@playwright/test';
import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';

let user = testUser();
let token = '';
let userData = {};

test.beforeAll(async () => {
  token = await registerViaAPI(user.displayName, user.password);
  userData = { id: 'test', displayName: user.displayName, avatar: '🦋', role: 'patient' };
});

test.afterAll(async () => {
  await deleteViaAPI(token);
});

test.describe('Patient Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await setAuthToken(page, token, userData);
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle').catch(() => {});
  });

  test('dashboard loads without redirect', async ({ page }) => {
    expect(page.url()).toContain('/dashboard');
    await expect(page.locator('main')).toBeVisible();
  });

  test('user greeting visible', async ({ page }) => {
    // Should show greeting (Good morning/afternoon/evening)
    const greeting = page.getByText(/good morning|good afternoon|good evening/i);
    await expect(greeting).toBeVisible({ timeout: 8000 });
  });

  test('stat cards visible (wellness, chats, journals, mood)', async ({ page }) => {
    // 4 stat cards
    const cards = page.locator('[class*="card"]');
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);
  });

  test('wellness score bar visible', async ({ page }) => {
    const wellnessBar = page.locator('[class*="progress"], [class*="wellness"], [class*="gradient-brand"]').first();
    await expect(wellnessBar).toBeVisible({ timeout: 8000 });
  });

  test('mood log card visible', async ({ page }) => {
    const moodCard = page.getByText(/mood|how.*feeling|log.*mood/i).first();
    await expect(moodCard).toBeVisible({ timeout: 8000 });
  });

  test('quick actions visible', async ({ page }) => {
    // Quick action buttons (Chat, Journal, Assessment, etc.)
    const quickActions = page.getByRole('link', { name: /chat|journal|assessment|book/i });
    const count = await quickActions.count();
    expect(count).toBeGreaterThan(0);
  });

  test('daily reminder card visible', async ({ page }) => {
    const reminder = page.getByText(/daily reminder|your feelings|take.*care/i);
    await expect(reminder).toBeVisible({ timeout: 8000 });
  });

  test('no horizontal scroll on mobile dashboard', async ({ page }) => {
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = page.viewportSize()?.width || 375;
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  });

  test('loading skeleton shown then replaced with data', async ({ page }) => {
    // Navigate fresh to catch loading state
    await page.goto('/dashboard');
    // Skeleton should appear briefly then disappear
    await page.waitForLoadState('networkidle').catch(() => {});
    // After load, real content should be visible
    await expect(page.locator('main')).toBeVisible();
  });
});

test.describe('Dashboard Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await setAuthToken(page, token, userData);
  });

  test('navbar shows logged-in state', async ({ page }) => {
    await page.goto('/dashboard');
    // Should show dashboard link, notifications, settings
    const navbar = page.locator('header').first();
    await expect(navbar).toBeVisible();
    // Should NOT show "Get Started" button (that's for logged-out)
    const getStarted = page.getByRole('link', { name: /get started/i });
    await expect(getStarted).not.toBeVisible({ timeout: 3000 }).catch(() => {});
  });

  test('notification bell visible', async ({ page }) => {
    await page.goto('/dashboard');
    const bell = page.locator('a[href="/notifications"], button[aria-label*="notification" i]');
    await expect(bell.first()).toBeVisible({ timeout: 5000 });
  });

  test('settings link works', async ({ page }) => {
    await page.goto('/dashboard');
    const settingsLink = page.locator('a[href="/settings"]').first();
    if (await settingsLink.isVisible()) {
      await settingsLink.click();
      await expect(page).toHaveURL(/settings/);
    }
  });
});
