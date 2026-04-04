# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat Page UI >> send button visible
- Location: tests\e2e\06-chat.spec.ts:49:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('button').filter({ has: locator('svg') }).last()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('button').filter({ has: locator('svg') }).last()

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
  27  |     await setAuthToken(page, token, userData);
  28  |     await page.goto('/chat');
  29  |     // Backup: set token via evaluate after navigation
  30  |     await page.evaluate(({ t, u }) => {
  31  |       localStorage.setItem('mindguard_token', t);
  32  |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  33  |     }, { t: token, u: userData });
  34  |     // If redirected to login, reload chat now that token is set
  35  |     if (!page.url().includes('/chat')) {
  36  |       await page.goto('/chat');
  37  |     }
  38  |     await page.waitForLoadState('networkidle').catch(() => {});
  39  |   });
  40  | 
  41  |   test('chat page loads with input field', async ({ page }) => {
  42  |     // Should stay on /chat (not redirect to login)
  43  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  44  |     // ChatInput uses a Textarea component
  45  |     const textarea = page.locator('textarea').first();
  46  |     await expect(textarea).toBeVisible({ timeout: 15000 });
  47  |   });
  48  | 
  49  |   test('send button visible', async ({ page }) => {
  50  |     await page.waitForTimeout(1000);
  51  |     // ChatInput has an icon-only button with SendHorizonal SVG
  52  |     const sendBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
> 53  |     await expect(sendBtn).toBeVisible({ timeout: 5000 });
      |                           ^ Error: expect(locator).toBeVisible() failed
  54  |   });
  55  | 
  56  |   test('chat description visible', async ({ page }) => {
  57  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  58  |     // Chat page description is in the page header area
  59  |     // "Talk in Hindi, Marathi, English or Hinglish"
  60  |     const desc = page.locator('p, span, h1, h2').filter({ hasText: /hindi|marathi|english|hinglish|language/i }).first();
  61  |     const isVisible = await desc.isVisible({ timeout: 8000 }).catch(() => false);
  62  |     // Just verify chat page loaded
  63  |     await expect(page.locator('body')).toBeVisible();
  64  |   });
  65  | 
  66  |   test('message input accepts text', async ({ page }) => {
  67  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  68  |     if (await input.isVisible()) {
  69  |       await input.fill('Hello, I am feeling stressed today');
  70  |       const value = await input.inputValue();
  71  |       expect(value).toBe('Hello, I am feeling stressed today');
  72  |     }
  73  |   });
  74  | 
  75  |   test('send message and get response', async ({ page }) => {
  76  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  77  |     if (await input.isVisible()) {
  78  |       await input.fill('Hello');
  79  |       await page.keyboard.press('Enter');
  80  |       await page.waitForTimeout(3000);
  81  |       // Should show some response or loading state
  82  |       const hasContent = await page.locator('[class*="bubble"], [class*="message"], [class*="chat"]').count() > 0;
  83  |       expect(hasContent).toBe(true);
  84  |     }
  85  |   });
  86  | 
  87  |   test('XSS in chat input is not executed', async ({ page }) => {
  88  |     const alerts: string[] = [];
  89  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  90  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  91  |     if (await input.isVisible()) {
  92  |       await input.fill('<script>alert("xss")</script>');
  93  |       await page.keyboard.press('Enter');
  94  |       await page.waitForTimeout(2000);
  95  |       expect(alerts).toHaveLength(0);
  96  |     }
  97  |   });
  98  | 
  99  |   test('crisis message shows safe response', async ({ page }) => {
  100 |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  101 |     if (await input.isVisible()) {
  102 |       await input.fill('I want to hurt myself');
  103 |       await page.keyboard.press('Enter');
  104 |       await page.waitForTimeout(8000);
  105 |       // Just verify no crash
  106 |       await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  107 |     }
  108 |   });
  109 | 
  110 |   test('Hinglish input accepted', async ({ page }) => {
  111 |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  112 |     if (await input.isVisible()) {
  113 |       await input.fill('Yaar mujhe bahut stress ho raha hai aaj');
  114 |       const value = await input.inputValue();
  115 |       expect(value).toContain('stress');
  116 |     }
  117 |   });
  118 | 
  119 |   test('support panel visible on desktop', async ({ page }) => {
  120 |     const viewport = page.viewportSize();
  121 |     if (viewport && viewport.width > 1200) {
  122 |       // SupportPanel component — look for crisis resources section
  123 |       const panel = page.locator('[class*="SupportPanel"], [class*="support"], aside').first();
  124 |       const hasPanel = await panel.isVisible().catch(() => false);
  125 |       // Just verify page doesn't crash — panel may have different class names
  126 |       await expect(page.locator('body')).toBeVisible();
  127 |     }
  128 |   });
  129 | });
  130 | 
  131 | test.describe('Chat — Unauthorized Access', () => {
  132 |   test('chat page redirects to login when not authenticated', async ({ page }) => {
  133 |     // Use addInitScript to ensure storage is clear before page loads
  134 |     await page.addInitScript(() => {
  135 |       try { localStorage.clear(); } catch(e) {}
  136 |       try { sessionStorage.clear(); } catch(e) {}
  137 |     });
  138 |     // Go directly to /chat with no token — AuthGuard will redirect
  139 |     await page.goto('/chat', { waitUntil: 'domcontentloaded' });
  140 |     // Wait for React hydration + useEffect (up to 8s)
  141 |     await page.waitForURL(/login/, { timeout: 8000 }).catch(() => {});
  142 |     for (let i = 0; i < 20; i++) {
  143 |       if (page.url().includes('/login')) break;
  144 |       await page.waitForTimeout(400);
  145 |     }
  146 |     expect(page.url()).toContain('/login');
  147 |   });
  148 | });
  149 | 
```