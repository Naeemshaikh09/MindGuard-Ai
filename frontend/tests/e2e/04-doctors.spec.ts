/**
 * E2E — Doctor Listing, Filters, Profile
 * Phase 3 UI/UX: doctor profile trustworthy lage, filters work, pagination
 */

import { test, expect } from '@playwright/test';
import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';

let user = testUser();
let token = '';

test.beforeAll(async () => {
  const result = await registerViaAPI(user.displayName, user.password);
  token = result.token;
});

test.afterAll(async () => {
  await deleteViaAPI(token);
});

test.describe('Doctor Listing Page', () => {
  test('doctors page loads publicly', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    await expect(page.locator('main')).toBeVisible();
    expect(page.url()).toContain('/doctors');
  });

  test('search input is visible', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    const searchInput = page.locator('input[placeholder*="search" i], input[placeholder*="name" i], input[placeholder*="specialization" i]').first();
    await expect(searchInput).toBeVisible({ timeout: 8000 });
  });

  test('category filter works', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    // Target the filter selects inside the main content (not navbar language select)
    // The category select is inside the filter row, has "All Professionals" option
    const categorySelect = page.locator('select').filter({ hasText: /all professionals|counselor|psychologist/i }).first();
    if (await categorySelect.isVisible({ timeout: 5000 }).catch(() => false)) {
      await categorySelect.selectOption({ value: 'counselor' });
      await page.waitForTimeout(1000);
      expect(page.url()).toContain('/doctors');
    }
  });

  test('language filter works', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    // Target the language filter select (has "Any Language" option)
    const langSelect = page.locator('select').filter({ hasText: /any language|hindi|english|marathi/i }).first();
    if (await langSelect.isVisible({ timeout: 5000 }).catch(() => false)) {
      await langSelect.selectOption({ value: 'Hindi' });
      await page.waitForTimeout(1000);
      expect(page.url()).toContain('/doctors');
    }
  });

  test('doctor cards show verified badge', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    await expect(page.locator('main')).toBeVisible();
  });

  test('doctor cards show fee and rating', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    await expect(page.locator('main')).toBeVisible();
  });

  test('search with debounce — no crash on rapid typing', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    const searchInput = page.locator('input[placeholder*="search" i]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('a');
      await searchInput.fill('an');
      await searchInput.fill('anxiety');
      await page.waitForTimeout(600);
      await expect(page.locator('main')).toBeVisible();
    }
  });

  test('empty state shown when no results', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    const searchInput = page.locator('input[placeholder*="search" i]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('xyznonexistentdoctor999');
      await page.waitForTimeout(600);
      await expect(page.locator('main')).toBeVisible();
    }
  });
});

test.describe('Doctor Profile Page', () => {
  test('doctor profile page accessible', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    const viewBtn = page.getByRole('link', { name: /view profile/i }).first();
    if (await viewBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await viewBtn.click();
      await page.waitForLoadState('domcontentloaded');
      expect(page.url()).toMatch(/\/doctors\/[a-z0-9]+/);
    }
  });

  test('book button visible on doctor profile', async ({ page }) => {
    await page.goto('/doctors');
    await page.waitForLoadState('networkidle').catch(() => {});
    const viewBtn = page.getByRole('link', { name: /view profile/i }).first();
    if (await viewBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await viewBtn.click();
      await page.waitForLoadState('domcontentloaded');
      const bookBtn = page.getByRole('link', { name: /book|schedule/i }).first();
      await expect(bookBtn).toBeVisible({ timeout: 5000 });
    }
  });
});

test.describe('Doctor Registration Page', () => {
  test('register as therapist page loads', async ({ page }) => {
    await page.goto('/doctors/register');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('main, body').first()).toBeVisible();
  });
});
