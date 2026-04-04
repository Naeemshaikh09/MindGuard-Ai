# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> XSS Prevention >> script injection in search field not executed
- Location: tests\e2e\07-security.spec.ts:74:7

# Error details

```
TypeError: fetch failed
```

# Test source

```ts
  1  | import { Page } from '@playwright/test';
  2  | 
  3  | // Correct localStorage keys from storage.ts
  4  | const TOKEN_KEY = 'mindguard_token';
  5  | const USER_KEY = 'mindguard_user';
  6  | 
  7  | // Use 127.0.0.1 to avoid IPv6 ::1 ECONNREFUSED issues
  8  | const API_BASE = 'http://127.0.0.1:5000';
  9  | 
  10 | // Unique test user generator
  11 | export function testUser() {
  12 |   const ts = Date.now().toString().slice(-7);
  13 |   return {
  14 |     displayName: `e2e${ts}`,
  15 |     password: 'E2eTest123!',
  16 |     avatar: '🦋',
  17 |   };
  18 | }
  19 | 
  20 | // Register a user via API (faster than UI for setup)
  21 | export async function registerViaAPI(displayName: string, password: string): Promise<{ token: string; user: object }> {
> 22 |   const res = await fetch(`${API_BASE}/api/auth/register`, {
     |               ^ TypeError: fetch failed
  23 |     method: 'POST',
  24 |     headers: { 'Content-Type': 'application/json' },
  25 |     body: JSON.stringify({ displayName, password, avatar: '🦋', ageGroup: '18-24', gender: 'prefer_not_to_say' }),
  26 |   });
  27 |   const data = await res.json();
  28 |   return {
  29 |     token: data.data?.token || '',
  30 |     user: data.data?.user || {},
  31 |   };
  32 | }
  33 | 
  34 | // Delete user via API (cleanup)
  35 | export async function deleteViaAPI(token: string) {
  36 |   if (!token) return;
  37 |   await fetch(`${API_BASE}/api/auth/account`, {
  38 |     method: 'DELETE',
  39 |     headers: { Authorization: `Bearer ${token}` },
  40 |   });
  41 | }
  42 | 
  43 | // Set auth token in localStorage using CORRECT keys from storage.ts
  44 | export async function setAuthToken(page: Page, token: string, user: object) {
  45 |   await page.addInitScript(({ token, user, tokenKey, userKey }) => {
  46 |     localStorage.setItem(tokenKey, token);
  47 |     localStorage.setItem(userKey, JSON.stringify(user));
  48 |   }, { token, user, tokenKey: TOKEN_KEY, userKey: USER_KEY });
  49 | }
  50 | 
  51 | // Wait for page to be fully loaded
  52 | export async function waitForLoad(page: Page) {
  53 |   await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  54 | }
  55 | 
```