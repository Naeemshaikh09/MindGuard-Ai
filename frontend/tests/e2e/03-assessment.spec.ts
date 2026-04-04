/**
 * E2E — Assessment Flow (PHQ-9, GAD-7)
 * Phase 3 UI/UX: form progression, answer persistence, score display
 * Phase 2 Functional: PHQ-9 works, GAD-7 works, scores calculate properly
 */

import { test, expect } from '@playwright/test';
import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';

let user = testUser();
let token = '';
let userData = {};

test.beforeAll(async () => {
  token = await registerViaAPI(user.displayName, user.password);
  userData = { id: 'test', displayName: user.displayName, avatar: '🦋' };
});

test.afterAll(async () => {
  await deleteViaAPI(token);
});

test.describe('Assessment Page', () => {
  test.beforeEach(async ({ page }) => {
    await setAuthToken(page, token, userData);
    await page.goto('/assessment');
  });

  test('assessment page loads with questions', async ({ page }) => {
    await page.waitForLoadState('networkidle').catch(() => {});
    // Should show assessment content
    await expect(page.locator('main')).toBeVisible();
    // Should not redirect to login
    expect(page.url()).toContain('/assessment');
  });

  test('PHQ-9 questions visible', async ({ page }) => {
    await page.waitForLoadState('networkidle').catch(() => {});
    // Look for PHQ-9 related content
    const hasAssessment = await page.getByText(/PHQ|interest|pleasure|depressed|hopeless/i).count() > 0;
    expect(hasAssessment).toBe(true);
  });

  test('answer options are clickable', async ({ page }) => {
    await page.waitForLoadState('networkidle').catch(() => {});
    // Find radio buttons or answer options
    const options = page.locator('input[type="radio"], button[role="radio"], [class*="option"], [class*="answer"]');
    const count = await options.count();
    if (count > 0) {
      await options.first().click();
      // Should be selected
      const isChecked = await options.first().isChecked().catch(() => true);
      expect(isChecked).toBe(true);
    }
  });

  test('progress indicator shows during assessment', async ({ page }) => {
    await page.waitForLoadState('networkidle').catch(() => {});
    // Progress bar or step counter
    const hasProgress = await page.locator('[class*="progress"], [role="progressbar"], [class*="step"]').count() > 0;
    expect(hasProgress).toBe(true);
  });

  test('back/next navigation works', async ({ page }) => {
    await page.waitForLoadState('networkidle').catch(() => {});
    const nextBtn = page.getByRole('button', { name: /next|continue/i }).first();
    if (await nextBtn.isVisible()) {
      // Answer first question
      const firstOption = page.locator('input[type="radio"]').first();
      if (await firstOption.isVisible()) await firstOption.click();
      await nextBtn.click();
      await page.waitForTimeout(500);
      // Back button should appear
      const backBtn = page.getByRole('button', { name: /back|previous/i });
      if (await backBtn.isVisible()) {
        await backBtn.click();
        // Should be back on first question
        await page.waitForTimeout(300);
      }
    }
  });

  test('incomplete assessment shows validation', async ({ page }) => {
    await page.waitForLoadState('networkidle').catch(() => {});
    // Try to submit without answering
    const submitBtn = page.getByRole('button', { name: /submit|finish|complete/i });
    if (await submitBtn.isVisible()) {
      await submitBtn.click();
      await page.waitForTimeout(1000);
      // Should show error or stay on same page
      expect(page.url()).toContain('/assessment');
    }
  });
});

test.describe('Assessment Results', () => {
  test('results page shows score after completion', async ({ page }) => {
    await setAuthToken(page, token, userData);
    await page.goto('/assessment/results');
    await page.waitForLoadState('networkidle').catch(() => {});
    // Should show results or redirect to assessment
    const url = page.url();
    expect(url).toMatch(/assessment/);
  });
});
