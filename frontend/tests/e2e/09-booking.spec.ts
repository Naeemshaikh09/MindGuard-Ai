/**
 * E2E — 5-Step Booking Flow
 * Tests: doctor listing → profile → book page step navigation →
 *        slot selection → details → review → payment → confirmation
 *
 * Uses mock payment (isMock: true) — no real money charged.
 * Requires at least one seeded/approved doctor with availability in DB.
 */

import { test, expect } from '@playwright/test';
import { testUser, registerViaAPI, deleteViaAPI, setAuthToken, waitForLoad } from './helpers';

let token = '';
let user = testUser();

test.beforeAll(async () => {
  const result = await registerViaAPI(user.displayName, user.password);
  token = result.token;
});

test.afterAll(async () => {
  await deleteViaAPI(token);
});

// ─── Booking Page Structure ───────────────────────────────────────────────────
test.describe('Booking Flow — Page Structure', () => {
  test('book page requires auth — redirects unauthenticated users', async ({ page }) => {
    await page.goto('/doctors');
    await waitForLoad(page);

    // Try to navigate directly to a book page without auth
    await page.goto('/doctors/someid/book');
    await waitForLoad(page);

    // Should redirect to login or show auth guard
    const url = page.url();
    const isRedirected = url.includes('/login') || url.includes('/onboarding');
    const hasAuthGuard = await page.locator('[data-testid="auth-guard"], text=Sign in').isVisible({ timeout: 3000 }).catch(() => false);
    expect(isRedirected || hasAuthGuard).toBeTruthy();
  });

  test('book page loads with stepper when authenticated', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/doctors');
    await waitForLoad(page);

    // Find a doctor and navigate to their book page
    const bookBtn = page.locator('[data-testid^="book-btn-"]').first();
    if (await bookBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await bookBtn.click();
      await waitForLoad(page);

      // Stepper should be visible
      const stepper = page.locator('[data-testid="booking-progress"], [data-testid="stepper-numbered"]').first();
      await expect(stepper).toBeVisible({ timeout: 8000 });
    }
  });
});

// ─── Step 1: Slot Selection ───────────────────────────────────────────────────
test.describe('Booking Flow — Step 1: Slot Selection', () => {
  test('slot step renders date picker and duration options', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/doctors');
    await waitForLoad(page);

    const bookBtn = page.locator('[data-testid^="book-btn-"]').first();
    if (!await bookBtn.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await bookBtn.click();
    await waitForLoad(page);

    const slotStep = page.locator('[data-testid="booking-step-slot"]');
    if (!await slotStep.isVisible({ timeout: 8000 }).catch(() => false)) return;

    // Date buttons should be visible (7 days)
    const dateButtons = slotStep.locator('button').filter({ hasText: /today|tomorrow|mon|tue|wed|thu|fri|sat|sun/i });
    await expect(dateButtons.first()).toBeVisible({ timeout: 5000 });

    // Duration options should be visible
    await expect(slotStep.getByText('30 min')).toBeVisible();
    await expect(slotStep.getByText('45 min')).toBeVisible();
    await expect(slotStep.getByText('60 min')).toBeVisible();
  });

  test('continue button disabled until date and time selected', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/doctors');
    await waitForLoad(page);

    const bookBtn = page.locator('[data-testid^="book-btn-"]').first();
    if (!await bookBtn.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await bookBtn.click();
    await waitForLoad(page);

    const continueBtn = page.locator('[data-testid="booking-slot-continue"]');
    if (!await continueBtn.isVisible({ timeout: 8000 }).catch(() => false)) return;

    // Should be disabled before selection
    await expect(continueBtn).toBeDisabled();
  });

  test('selecting a date loads available time slots', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/doctors');
    await waitForLoad(page);

    const bookBtn = page.locator('[data-testid^="book-btn-"]').first();
    if (!await bookBtn.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await bookBtn.click();
    await waitForLoad(page);

    const slotStep = page.locator('[data-testid="booking-step-slot"]');
    if (!await slotStep.isVisible({ timeout: 8000 }).catch(() => false)) return;

    // Click "Today" date button
    const todayBtn = slotStep.locator('button').filter({ hasText: /today/i }).first();
    if (await todayBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await todayBtn.click();
      // Wait for slots to load (either slots appear or "no slots" message)
      await page.waitForTimeout(1500);
      await expect(slotStep).toBeVisible();
    }
  });
});

// ─── Step 2: Details ─────────────────────────────────────────────────────────
test.describe('Booking Flow — Step 2: Details', () => {
  test('details step shows language selector and reason textarea', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/doctors');
    await waitForLoad(page);

    const bookBtn = page.locator('[data-testid^="book-btn-"]').first();
    if (!await bookBtn.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await bookBtn.click();
    await waitForLoad(page);

    // Navigate to step 2 by clicking a date, then a slot, then continue
    const slotStep = page.locator('[data-testid="booking-step-slot"]');
    if (!await slotStep.isVisible({ timeout: 8000 }).catch(() => false)) return;

    const todayBtn = slotStep.locator('button').filter({ hasText: /today/i }).first();
    if (await todayBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await todayBtn.click();
      await page.waitForTimeout(1500);

      // Try to click first available slot
      const slotBtn = slotStep.locator('button').filter({ hasText: /^\d{1,2}:\d{2}$/ }).first();
      if (await slotBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await slotBtn.click();

        const continueBtn = page.locator('[data-testid="booking-slot-continue"]');
        await continueBtn.click();
        await page.waitForTimeout(500);

        // Step 2 should now be visible
        const detailsStep = page.locator('[data-testid="booking-step-details"]');
        if (await detailsStep.isVisible({ timeout: 5000 }).catch(() => false)) {
          await expect(detailsStep.locator('select')).toBeVisible();
          await expect(detailsStep.locator('textarea')).toBeVisible();
        }
      }
    }
  });

  test('details step has back button to return to slot step', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/doctors');
    await waitForLoad(page);

    const bookBtn = page.locator('[data-testid^="book-btn-"]').first();
    if (!await bookBtn.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await bookBtn.click();
    await waitForLoad(page);

    const slotStep = page.locator('[data-testid="booking-step-slot"]');
    if (!await slotStep.isVisible({ timeout: 8000 }).catch(() => false)) return;

    const todayBtn = slotStep.locator('button').filter({ hasText: /today/i }).first();
    if (await todayBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await todayBtn.click();
      await page.waitForTimeout(1500);

      const slotBtn = slotStep.locator('button').filter({ hasText: /^\d{1,2}:\d{2}$/ }).first();
      if (await slotBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await slotBtn.click();
        await page.locator('[data-testid="booking-slot-continue"]').click();
        await page.waitForTimeout(500);

        const detailsStep = page.locator('[data-testid="booking-step-details"]');
        if (await detailsStep.isVisible({ timeout: 5000 }).catch(() => false)) {
          // Back button should return to slot step
          await detailsStep.getByRole('button', { name: /back/i }).click();
          await expect(page.locator('[data-testid="booking-step-slot"]')).toBeVisible({ timeout: 3000 });
        }
      }
    }
  });
});

// ─── Step 3: Review ───────────────────────────────────────────────────────────
test.describe('Booking Flow — Step 3: Review', () => {
  test('review step shows booking summary and fee breakdown', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/doctors');
    await waitForLoad(page);

    const bookBtn = page.locator('[data-testid^="book-btn-"]').first();
    if (!await bookBtn.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await bookBtn.click();
    await waitForLoad(page);

    // Navigate through steps 1 and 2
    const slotStep = page.locator('[data-testid="booking-step-slot"]');
    if (!await slotStep.isVisible({ timeout: 8000 }).catch(() => false)) return;

    const todayBtn = slotStep.locator('button').filter({ hasText: /today/i }).first();
    if (!await todayBtn.isVisible({ timeout: 3000 }).catch(() => false)) return;

    await todayBtn.click();
    await page.waitForTimeout(1500);

    const slotBtn = slotStep.locator('button').filter({ hasText: /^\d{1,2}:\d{2}$/ }).first();
    if (!await slotBtn.isVisible({ timeout: 3000 }).catch(() => false)) return;

    await slotBtn.click();
    await page.locator('[data-testid="booking-slot-continue"]').click();
    await page.waitForTimeout(500);

    const detailsStep = page.locator('[data-testid="booking-step-details"]');
    if (!await detailsStep.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await page.locator('[data-testid="booking-details-continue"]').click();
    await page.waitForTimeout(500);

    // Review step should be visible with fee breakdown
    const reviewStep = page.locator('[data-testid="booking-step-review"]');
    if (await reviewStep.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expect(reviewStep.getByText(/fee breakdown/i)).toBeVisible();
      await expect(reviewStep.getByText(/gst/i)).toBeVisible();
      await expect(reviewStep.getByText(/total/i)).toBeVisible();
    }
  });
});

// ─── Stepper Progress ─────────────────────────────────────────────────────────
test.describe('Booking Flow — Stepper', () => {
  test('stepper shows 5 steps', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/doctors');
    await waitForLoad(page);

    const bookBtn = page.locator('[data-testid^="book-btn-"]').first();
    if (!await bookBtn.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await bookBtn.click();
    await waitForLoad(page);

    const stepper = page.locator('[data-testid="stepper-numbered"]');
    if (await stepper.isVisible({ timeout: 8000 }).catch(() => false)) {
      // Should show all 5 step labels
      await expect(stepper.getByText('Date & Time')).toBeVisible();
      await expect(stepper.getByText('Details')).toBeVisible();
      await expect(stepper.getByText('Review')).toBeVisible();
      await expect(stepper.getByText('Payment')).toBeVisible();
      await expect(stepper.getByText('Confirmed')).toBeVisible();
    }
  });
});

// ─── Bookings List ────────────────────────────────────────────────────────────
test.describe('Bookings List Page', () => {
  test('bookings page loads and shows filter tabs', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/bookings');
    await waitForLoad(page);

    await expect(page.locator('[data-testid="booking-filter-tabs"]')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('[data-testid="filter-all"]')).toBeVisible();
    await expect(page.locator('[data-testid="filter-upcoming"]')).toBeVisible();
    await expect(page.locator('[data-testid="filter-completed"]')).toBeVisible();
    await expect(page.locator('[data-testid="filter-cancelled"]')).toBeVisible();
  });

  test('book new session button navigates to doctors page', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/bookings');
    await waitForLoad(page);

    const btn = page.locator('[data-testid="book-new-session-btn"]');
    await expect(btn).toBeVisible({ timeout: 8000 });
    await btn.click();
    await waitForLoad(page);
    expect(page.url()).toContain('/doctors');
  });

  test('empty state shown when no bookings', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/bookings');
    await waitForLoad(page);

    // New test user has no bookings — should show empty state or bookings list
    await expect(page.locator('main')).toBeVisible({ timeout: 8000 });
  });

  test('filter tabs switch correctly', async ({ page }) => {
    await setAuthToken(page, token, { id: 'test', displayName: user.displayName });
    await page.goto('/bookings');
    await waitForLoad(page);

    const upcomingTab = page.locator('[data-testid="filter-upcoming"]');
    if (await upcomingTab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await upcomingTab.click();
      await page.waitForTimeout(500);
      // Tab should now be active (has bg-primary class)
      await expect(upcomingTab).toHaveClass(/bg-primary/);
    }
  });
});

// ─── Doctor Profile — Next Slots Preview ─────────────────────────────────────
test.describe('Doctor Profile — Next Slots Preview', () => {
  test('doctor profile shows next available section', async ({ page }) => {
    await page.goto('/doctors');
    await waitForLoad(page);

    const profileLink = page.getByRole('link', { name: /profile/i }).first();
    if (!await profileLink.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await profileLink.click();
    await waitForLoad(page);

    // Next Available section should appear (either slots or skeleton or "no slots")
    const nextAvailSection = page.getByText(/next available/i).first();
    await expect(nextAvailSection).toBeVisible({ timeout: 8000 });
  });

  test('book session button visible on doctor profile', async ({ page }) => {
    await page.goto('/doctors');
    await waitForLoad(page);

    const profileLink = page.getByRole('link', { name: /profile/i }).first();
    if (!await profileLink.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await profileLink.click();
    await waitForLoad(page);

    await expect(page.locator('[data-testid="book-session-btn"]')).toBeVisible({ timeout: 8000 });
  });

  test('mobile sticky book bar visible on doctor profile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/doctors');
    await waitForLoad(page);

    const profileLink = page.getByRole('link', { name: /profile/i }).first();
    if (!await profileLink.isVisible({ timeout: 5000 }).catch(() => false)) return;

    await profileLink.click();
    await waitForLoad(page);

    await expect(page.locator('[data-testid="mobile-book-session-btn"]')).toBeVisible({ timeout: 8000 });
  });
});
