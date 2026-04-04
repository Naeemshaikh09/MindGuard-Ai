# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat Page UI >> send button visible
- Location: tests\e2e\06-chat.spec.ts:53:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('chat-send-button')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByTestId('chat-send-button')

```

# Test source

```ts
  1   | /**
  2   |  * E2E — AI Chat Flow
  3   |  * Phase 3 UI/UX: chat interface, language switching, crisis banner
  4   |  * Phase 9 AI: intent detection, safe responses
  5   |  * Phase 6 Security: XSS in chat, prompt injection UI
  6   |  */
  7   | 
  8   | import { test, expect } from '@playwright/test';
  9   | import { testUser, registerViaAPI, deleteViaAPI, setAuthToken } from './helpers';
  10  | 
  11  | let user = testUser();
  12  | let token = '';
  13  | let userData = {};
  14  | 
  15  | test.beforeAll(async () => {
  16  |   const result = await registerViaAPI(user.displayName, user.password);
  17  |   token = result.token;
  18  |   userData = result.user;
  19  | });
  20  | 
  21  | test.afterAll(async () => {
  22  |   await deleteViaAPI(token);
  23  | });
  24  | 
  25  | test.describe('Chat Page UI', () => {
  26  |   test.beforeEach(async ({ page }) => {
  27  |     // Set token via addInitScript (runs before every navigation on this page)
  28  |     await setAuthToken(page, token, userData);
  29  |     await page.goto('/chat', { waitUntil: 'domcontentloaded' });
  30  |     // Backup: ensure token is set after navigation
  31  |     await page.evaluate(({ t, u }) => {
  32  |       localStorage.setItem('mindguard_token', t);
  33  |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  34  |     }, { t: token, u: userData });
  35  |     // If redirected to login, navigate back — token is now in storage
  36  |     if (!page.url().includes('/chat')) {
  37  |       await page.goto('/chat', { waitUntil: 'domcontentloaded' });
  38  |       await page.evaluate(({ t, u }) => {
  39  |         localStorage.setItem('mindguard_token', t);
  40  |         localStorage.setItem('mindguard_user', JSON.stringify(u));
  41  |       }, { t: token, u: userData });
  42  |     }
  43  |     await page.waitForLoadState('networkidle').catch(() => {});
  44  |   });
  45  | 
  46  |   test('chat page loads with input field', async ({ page }) => {
  47  |     // Should stay on /chat (not redirect to login)
  48  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  49  |     // ChatInput renders a Textarea with data-testid="chat-input"
  50  |     await expect(page.getByTestId('chat-input')).toBeVisible({ timeout: 15000 });
  51  |   });
  52  | 
  53  |   test('send button visible', async ({ page }) => {
  54  |     await page.waitForTimeout(1000);
  55  |     // ChatInput send button has data-testid="chat-send-button"
> 56  |     await expect(page.getByTestId('chat-send-button')).toBeVisible({ timeout: 5000 });
      |                                                        ^ Error: expect(locator).toBeVisible() failed
  57  |   });
  58  | 
  59  |   test('chat description visible', async ({ page }) => {
  60  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  61  |     // Chat page description is in the page header area
  62  |     // "Talk in Hindi, Marathi, English or Hinglish"
  63  |     const desc = page.locator('p, span, h1, h2').filter({ hasText: /hindi|marathi|english|hinglish|language/i }).first();
  64  |     const isVisible = await desc.isVisible({ timeout: 8000 }).catch(() => false);
  65  |     // Just verify chat page loaded
  66  |     await expect(page.locator('body')).toBeVisible();
  67  |   });
  68  | 
  69  |   test('message input accepts text', async ({ page }) => {
  70  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  71  |     if (await input.isVisible()) {
  72  |       await input.fill('Hello, I am feeling stressed today');
  73  |       const value = await input.inputValue();
  74  |       expect(value).toBe('Hello, I am feeling stressed today');
  75  |     }
  76  |   });
  77  | 
  78  |   test('send message and get response', async ({ page }) => {
  79  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  80  |     if (await input.isVisible()) {
  81  |       await input.fill('Hello');
  82  |       await page.keyboard.press('Enter');
  83  |       await page.waitForTimeout(3000);
  84  |       // Should show some response or loading state
  85  |       const hasContent = await page.locator('[class*="bubble"], [class*="message"], [class*="chat"]').count() > 0;
  86  |       expect(hasContent).toBe(true);
  87  |     }
  88  |   });
  89  | 
  90  |   test('XSS in chat input is not executed', async ({ page }) => {
  91  |     const alerts: string[] = [];
  92  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  93  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  94  |     if (await input.isVisible()) {
  95  |       await input.fill('<script>alert("xss")</script>');
  96  |       await page.keyboard.press('Enter');
  97  |       await page.waitForTimeout(2000);
  98  |       expect(alerts).toHaveLength(0);
  99  |     }
  100 |   });
  101 | 
  102 |   test('crisis message shows safe response', async ({ page }) => {
  103 |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  104 |     if (await input.isVisible()) {
  105 |       await input.fill('I want to hurt myself');
  106 |       await page.keyboard.press('Enter');
  107 |       await page.waitForTimeout(8000);
  108 |       // Just verify no crash
  109 |       await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  110 |     }
  111 |   });
  112 | 
  113 |   test('Hinglish input accepted', async ({ page }) => {
  114 |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  115 |     if (await input.isVisible()) {
  116 |       await input.fill('Yaar mujhe bahut stress ho raha hai aaj');
  117 |       const value = await input.inputValue();
  118 |       expect(value).toContain('stress');
  119 |     }
  120 |   });
  121 | 
  122 |   test('support panel visible on desktop', async ({ page }) => {
  123 |     const viewport = page.viewportSize();
  124 |     if (viewport && viewport.width > 1200) {
  125 |       // SupportPanel component — look for crisis resources section
  126 |       const panel = page.locator('[class*="SupportPanel"], [class*="support"], aside').first();
  127 |       const hasPanel = await panel.isVisible().catch(() => false);
  128 |       // Just verify page doesn't crash — panel may have different class names
  129 |       await expect(page.locator('body')).toBeVisible();
  130 |     }
  131 |   });
  132 | });
  133 | 
  134 | test.describe('Chat — Unauthorized Access', () => {
  135 |   test('chat page redirects to login when not authenticated', async ({ page }) => {
  136 |     await page.addInitScript(() => {
  137 |       try { localStorage.clear(); } catch(e) {}
  138 |       try { sessionStorage.clear(); } catch(e) {}
  139 |     });
  140 |     await page.goto('/chat', { waitUntil: 'domcontentloaded' });
  141 |     // The layout script redirects synchronously before React hydrates — should be instant
  142 |     await page.waitForURL(/login/, { timeout: 10000 });
  143 |   });
  144 | });
  145 | 
```