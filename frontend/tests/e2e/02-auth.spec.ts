/**
 * E2E — Authentication Flows
 * Phase 3 UI/UX + Phase 6 Security: signup, login, logout, forgot password, validation
 */

import { test, expect } from '@playwright/test';
import { testUser, registerViaAPI, deleteViaAPI } from './helpers';

test.describe('Signup / Onboarding Flow', () => {
  let token = '';

  test.afterAll(async () => {
    await deleteViaAPI(token);
  });

  test('onboarding page loads with welcome card', async ({ page }) => {
    await page.goto('/onboarding');
    await expect(page.getByText(/welcome to mindguard/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /begin|start|next/i })).toBeVisible();
  });

  test('step 1 → step 2 navigation works', async ({ page }) => {
    await page.goto('/onboarding');
    await page.getByRole('button', { name: /begin|start|next/i }).click();
    // Should show consent/privacy step
    await expect(page.getByText(/consent|privacy|agree/i).first()).toBeVisible({ timeout: 5000 });
  });

  test('progress bar advances through steps', async ({ page }) => {
    await page.goto('/onboarding');
    // Step 1 of 5
    await expect(page.getByText(/step 1/i)).toBeVisible();
    await page.getByRole('button', { name: /begin|start|next/i }).click();
    await expect(page.getByText(/step 2/i)).toBeVisible({ timeout: 5000 });
  });

  test('back button works', async ({ page }) => {
    await page.goto('/onboarding');
    await page.getByRole('button', { name: /begin|start|next/i }).click();
    await page.waitForTimeout(500);
    const backBtn = page.getByRole('button', { name: /back/i });
    if (await backBtn.isVisible()) {
      await backBtn.click();
      await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
    }
  });

  test('profile setup — password strength indicator shows', async ({ page }) => {
    await page.goto('/onboarding');
    // Navigate to profile step (step 3)
    await page.getByRole('button', { name: /begin|start|next/i }).click();
    await page.waitForTimeout(300);
    const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
    if (await nextBtn.isVisible()) await nextBtn.click();
    await page.waitForTimeout(300);

    // Find password field
    const pwField = page.locator('input[type="password"]').first();
    if (await pwField.isVisible()) {
      await pwField.fill('abc');
      await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
      await pwField.fill('StrongPass123!');
      await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
    }
  });

  test('profile setup — short password rejected', async ({ page }) => {
    await page.goto('/onboarding');
    await page.getByRole('button', { name: /begin|start|next/i }).click();
    await page.waitForTimeout(300);
    const nextBtn = page.getByRole('button', { name: /next|continue|agree/i }).first();
    if (await nextBtn.isVisible()) await nextBtn.click();
    await page.waitForTimeout(300);

    const pwField = page.locator('input[type="password"]').first();
    if (await pwField.isVisible()) {
      await pwField.fill('123');
      await page.getByRole('button', { name: /continue|next/i }).last().click();
      await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
    }
  });

  test('onboarding progress saved to localStorage', async ({ page }) => {
    await page.goto('/onboarding');
    await page.getByRole('button', { name: /begin|start|next/i }).click();
    await page.waitForTimeout(500);
    // Check localStorage has step saved
    const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
    expect(step).toBeTruthy();
  });
});

test.describe('Login Flow', () => {
  let user = testUser();
  let token = '';

  test.beforeAll(async () => {
    token = await registerViaAPI(user.displayName, user.password);
  });

  test.afterAll(async () => {
    await deleteViaAPI(token);
  });

  test('login page loads correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText(/welcome back/i)).toBeVisible();
    await expect(page.locator('input').first()).toBeVisible();
  });

  test('valid login redirects to dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input').first().fill(user.displayName);
    await page.locator('input[type="password"]').fill(user.password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/dashboard|assessment/, { timeout: 10000 });
    expect(page.url()).toMatch(/dashboard|assessment/);
  });

  test('wrong password shows error', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input').first().fill(user.displayName);
    await page.locator('input[type="password"]').fill('wrongpassword');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid|incorrect|wrong/i)).toBeVisible({ timeout: 5000 });
  });

  test('empty fields show validation', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /sign in/i }).click();
    // HTML5 validation or custom error
    const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
    expect(hasError).toBe(true);
  });

  test('password show/hide toggle works', async ({ page }) => {
    await page.goto('/login');
    const pwField = page.locator('input[type="password"]');
    await pwField.fill('testpassword');
    // Click eye icon
    const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
    await eyeBtn.click();
    await expect(page.locator('input[type="text"]').last()).toBeVisible({ timeout: 2000 });
  });

  test('forgot password link navigates correctly', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: /forgot/i }).click();
    await expect(page).toHaveURL(/forgot-password/);
  });
});

test.describe('Logout', () => {
  let user = testUser();
  let token = '';

  test.beforeAll(async () => {
    token = await registerViaAPI(user.displayName, user.password);
  });

  test.afterAll(async () => {
    await deleteViaAPI(token);
  });

  test('logout clears session and redirects to home', async ({ page }) => {
    // Login first
    await page.goto('/login');
    await page.locator('input').first().fill(user.displayName);
    await page.locator('input[type="password"]').fill(user.password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/dashboard|assessment/, { timeout: 10000 });

    // Logout
    const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
    if (await logoutBtn.isVisible()) {
      await logoutBtn.click();
    } else {
      // Mobile — open menu first
      await page.locator('button').filter({ has: page.locator('svg') }).last().click();
      await page.getByRole('button', { name: /logout/i }).click();
    }

    await page.waitForURL('/', { timeout: 8000 });
    expect(page.url()).toMatch(/localhost:3000\/?$/);

    // Token should be cleared
    const storedToken = await page.evaluate(() => localStorage.getItem('mg_token'));
    expect(storedToken).toBeFalsy();
  });
});

test.describe('Forgot Password Flow', () => {
  test('forgot password page loads', async ({ page }) => {
    await page.goto('/forgot-password');
    await expect(page.locator('input').first()).toBeVisible();
  });

  test('missing fields show error', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.getByRole('button', { name: /send|reset|submit/i }).click();
    // Should show some validation
    await page.waitForTimeout(1000);
    const hasError = await page.locator('[class*="error"], [class*="red"], [class*="border-red"]').count() > 0;
    expect(hasError).toBe(true);
  });
});

test.describe('Security — Frontend Auth', () => {
  test('XSS in login field is not executed', async ({ page }) => {
    const alerts: string[] = [];
    page.on('dialog', dialog => {
      alerts.push(dialog.message());
      dialog.dismiss();
    });

    await page.goto('/login');
    await page.locator('input').first().fill('<script>alert("xss")</script>');
    await page.locator('input[type="password"]').fill('test123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForTimeout(1000);
    expect(alerts).toHaveLength(0); // No alert dialogs
  });

  test('auth token not exposed in URL', async ({ page }) => {
    await page.goto('/login');
    // URL should never contain token
    expect(page.url()).not.toContain('token=');
    expect(page.url()).not.toContain('jwt=');
  });

  test('session expired screen shown for invalid token', async ({ page }) => {
    // Set an invalid token
    await page.addInitScript(() => {
      localStorage.setItem('mg_token', 'invalid.expired.token');
      localStorage.setItem('mg_user', JSON.stringify({ id: 'fake', displayName: 'test' }));
    });
    await page.goto('/dashboard');
    // Should redirect to login
    await page.waitForURL(/login/, { timeout: 8000 }).catch(() => {});
    expect(page.url()).toContain('/login');
  });
});
