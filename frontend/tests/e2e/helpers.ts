import { Page } from '@playwright/test';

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
export async function registerViaAPI(displayName: string, password: string): Promise<string> {
  const res = await fetch('http://localhost:5000/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName, password, avatar: '🦋', ageGroup: '18-24', gender: 'prefer_not_to_say' }),
  });
  const data = await res.json();
  return data.data?.token || '';
}

// Delete user via API (cleanup)
export async function deleteViaAPI(token: string) {
  if (!token) return;
  await fetch('http://localhost:5000/api/auth/account', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

// Set auth token in localStorage (simulate logged-in state)
export async function setAuthToken(page: Page, token: string, user: object) {
  await page.addInitScript(({ token, user }) => {
    localStorage.setItem('mg_token', token);
    localStorage.setItem('mg_user', JSON.stringify(user));
  }, { token, user });
}

// Wait for page to be fully loaded (no spinners)
export async function waitForLoad(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
}
