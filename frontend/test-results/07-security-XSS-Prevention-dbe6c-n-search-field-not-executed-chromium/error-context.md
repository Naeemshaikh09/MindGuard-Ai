# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> XSS Prevention >> script injection in search field not executed
- Location: tests\e2e\07-security.spec.ts:75:7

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
  7  | // Unique test user generator
  8  | export function testUser() {
  9  |   const ts = Date.now().toString().slice(-7);
  10 |   return {
  11 |     displayName: `e2e${ts}`,
  12 |     password: 'E2eTest123!',
  13 |     avatar: '🦋',
  14 |   };
  15 | }
  16 | 
  17 | // Register a user via API (faster than UI for setup)
  18 | export async function registerViaAPI(displayName: string, password: string): Promise<{ token: string; user: object }> {
> 19 |   const res = await fetch('http://localhost:5000/api/auth/register', {
     |               ^ TypeError: fetch failed
  20 |     method: 'POST',
  21 |     headers: { 'Content-Type': 'application/json' },
  22 |     body: JSON.stringify({ displayName, password, avatar: '🦋', ageGroup: '18-24', gender: 'prefer_not_to_say' }),
  23 |   });
  24 |   const data = await res.json();
  25 |   return {
  26 |     token: data.data?.token || '',
  27 |     user: data.data?.user || {},
  28 |   };
  29 | }
  30 | 
  31 | // Delete user via API (cleanup)
  32 | export async function deleteViaAPI(token: string) {
  33 |   if (!token) return;
  34 |   await fetch('http://localhost:5000/api/auth/account', {
  35 |     method: 'DELETE',
  36 |     headers: { Authorization: `Bearer ${token}` },
  37 |   });
  38 | }
  39 | 
  40 | // Set auth token in localStorage using CORRECT keys from storage.ts
  41 | export async function setAuthToken(page: Page, token: string, user: object) {
  42 |   await page.addInitScript(({ token, user, tokenKey, userKey }) => {
  43 |     localStorage.setItem(tokenKey, token);
  44 |     localStorage.setItem(userKey, JSON.stringify(user));
  45 |   }, { token, user, tokenKey: TOKEN_KEY, userKey: USER_KEY });
  46 | }
  47 | 
  48 | // Wait for page to be fully loaded
  49 | export async function waitForLoad(page: Page) {
  50 |   await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  51 | }
  52 | 
```