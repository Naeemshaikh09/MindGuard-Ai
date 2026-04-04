import { Page } from '@playwright/test';

// Correct localStorage keys from storage.ts
const TOKEN_KEY = 'mindguard_token';
const USER_KEY = 'mindguard_user';

// Use 127.0.0.1 to avoid IPv6 ::1 ECONNREFUSED issues
const API_BASE = 'http://127.0.0.1:5000';

// Unique test user generator
export function testUser() {
  const ts = Date.now().toString().slice(-7);
  return {
    displayName: `e2e${ts}`,
    password: 'E2eTest123!',
    avatar: '🦋',
  };
}

// Register a user via API (faster than UI for setup)
export async function registerViaAPI(displayName: string, password: string): Promise<{ token: string; user: object }> {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName, password, avatar: '🦋', ageGroup: '18-24', gender: 'prefer_not_to_say' }),
  });
  const data = await res.json();
  return {
    token: data.data?.token || '',
    user: data.data?.user || {},
  };
}

// Delete user via API (cleanup)
export async function deleteViaAPI(token: string) {
  if (!token) return;
  await fetch(`${API_BASE}/api/auth/account`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

// Set auth token in localStorage using CORRECT keys from storage.ts
export async function setAuthToken(page: Page, token: string, user: object) {
  await page.addInitScript(({ token, user, tokenKey, userKey }) => {
    localStorage.setItem(tokenKey, token);
    localStorage.setItem(userKey, JSON.stringify(user));
  }, { token, user, tokenKey: TOKEN_KEY, userKey: USER_KEY });
}

// Wait for page to be fully loaded
export async function waitForLoad(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
}
