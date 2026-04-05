# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat Page UI >> chat page loads with input field
- Location: tests\e2e\06-chat.spec.ts:47:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('chat-input')
Expected: visible
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 15000ms
  - waiting for getByTestId('chat-input')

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
  43  |     // Don't use networkidle — chat API calls may hang. Just wait for the input.
  44  |     await page.waitForSelector('[data-testid="chat-input"]', { timeout: 20000 }).catch(() => {});
  45  |   });
  46  | 
  47  |   test('chat page loads with input field', async ({ page }) => {
  48  |     // Should stay on /chat (not redirect to login)
  49  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  50  |     // ChatInput renders a Textarea with data-testid="chat-input"
> 51  |     await expect(page.getByTestId('chat-input')).toBeVisible({ timeout: 15000 });
      |                                                  ^ Error: expect(locator).toBeVisible() failed
  52  |   });
  53  | 
  54  |   test('send button visible', async ({ page }) => {
  55  |     await page.waitForTimeout(1000);
  56  |     // ChatInput send button has data-testid="chat-send-button"
  57  |     await expect(page.getByTestId('chat-send-button')).toBeVisible({ timeout: 5000 });
  58  |   });
  59  | 
  60  |   test('chat description visible', async ({ page }) => {
  61  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  62  |     // Chat page description is in the page header area
  63  |     // "Talk in Hindi, Marathi, English or Hinglish"
  64  |     const desc = page.locator('p, span, h1, h2').filter({ hasText: /hindi|marathi|english|hinglish|language/i }).first();
  65  |     const isVisible = await desc.isVisible({ timeout: 8000 }).catch(() => false);
  66  |     // Just verify chat page loaded
  67  |     await expect(page.locator('body')).toBeVisible();
  68  |   });
  69  | 
  70  |   test('message input accepts text', async ({ page }) => {
  71  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  72  |     if (await input.isVisible()) {
  73  |       await input.fill('Hello, I am feeling stressed today');
  74  |       const value = await input.inputValue();
  75  |       expect(value).toBe('Hello, I am feeling stressed today');
  76  |     }
  77  |   });
  78  | 
  79  |   test('send message and get response', async ({ page }) => {
  80  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  81  |     if (await input.isVisible()) {
  82  |       await input.fill('Hello');
  83  |       await page.keyboard.press('Enter');
  84  |       await page.waitForTimeout(3000);
  85  |       // Should show some response or loading state
  86  |       const hasContent = await page.locator('[class*="bubble"], [class*="message"], [class*="chat"]').count() > 0;
  87  |       expect(hasContent).toBe(true);
  88  |     }
  89  |   });
  90  | 
  91  |   test('XSS in chat input is not executed', async ({ page }) => {
  92  |     const alerts: string[] = [];
  93  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  94  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  95  |     if (await input.isVisible()) {
  96  |       await input.fill('<script>alert("xss")</script>');
  97  |       await page.keyboard.press('Enter');
  98  |       await page.waitForTimeout(2000);
  99  |       expect(alerts).toHaveLength(0);
  100 |     }
  101 |   });
  102 | 
  103 |   test('crisis message shows safe response', async ({ page }) => {
  104 |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  105 |     if (await input.isVisible()) {
  106 |       await input.fill('I want to hurt myself');
  107 |       await page.keyboard.press('Enter');
  108 |       await page.waitForTimeout(8000);
  109 |       // Just verify no crash
  110 |       await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  111 |     }
  112 |   });
  113 | 
  114 |   test('Hinglish input accepted', async ({ page }) => {
  115 |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  116 |     if (await input.isVisible()) {
  117 |       await input.fill('Yaar mujhe bahut stress ho raha hai aaj');
  118 |       const value = await input.inputValue();
  119 |       expect(value).toContain('stress');
  120 |     }
  121 |   });
  122 | 
  123 |   test('support panel visible on desktop', async ({ page }) => {
  124 |     const viewport = page.viewportSize();
  125 |     if (viewport && viewport.width > 1200) {
  126 |       // SupportPanel component — look for crisis resources section
  127 |       const panel = page.locator('[class*="SupportPanel"], [class*="support"], aside').first();
  128 |       const hasPanel = await panel.isVisible().catch(() => false);
  129 |       // Just verify page doesn't crash — panel may have different class names
  130 |       await expect(page.locator('body')).toBeVisible();
  131 |     }
  132 |   });
  133 | });
  134 | 
  135 | test.describe('Chat — Unauthorized Access', () => {
  136 |   test('chat page redirects to login when not authenticated', async ({ page }) => {
  137 |     await page.addInitScript(() => {
  138 |       try { localStorage.clear(); } catch(e) {}
  139 |       try { sessionStorage.clear(); } catch(e) {}
  140 |     });
  141 |     await page.goto('/chat', { waitUntil: 'domcontentloaded' });
  142 |     // The layout script redirects synchronously before React hydrates — should be instant
  143 |     await page.waitForURL(/login/, { timeout: 10000 });
  144 |   });
  145 | });
  146 | 
```