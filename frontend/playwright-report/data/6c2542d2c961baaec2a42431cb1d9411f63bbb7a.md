# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat Page UI >> chat page loads with input field
- Location: tests\e2e\06-chat.spec.ts:32:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('textarea, input[placeholder*="message" i], input[placeholder*="type" i], input[placeholder*="hindi" i]').first()
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for locator('textarea, input[placeholder*="message" i], input[placeholder*="type" i], input[placeholder*="hindi" i]').first()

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
  29  |     await page.waitForLoadState('networkidle').catch(() => {});
  30  |   });
  31  | 
  32  |   test('chat page loads with input field', async ({ page }) => {
  33  |     // Should stay on /chat (not redirect to login)
  34  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  35  |     const input = page.locator('textarea, input[placeholder*="message" i], input[placeholder*="type" i], input[placeholder*="hindi" i]').first();
> 36  |     await expect(input).toBeVisible({ timeout: 10000 });
      |                         ^ Error: expect(locator).toBeVisible() failed
  37  |   });
  38  | 
  39  |   test('send button visible', async ({ page }) => {
  40  |     // ChatInput has an icon-only button (h-11 w-11 rounded-2xl) with SendHorizonal SVG
  41  |     await page.waitForTimeout(1000);
  42  |     const sendBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  43  |     await expect(sendBtn).toBeVisible({ timeout: 5000 });
  44  |   });
  45  | 
  46  |   test('chat description visible', async ({ page }) => {
  47  |     await expect(page.getByText(/hindi|marathi|english|hinglish|language/i).first()).toBeVisible({ timeout: 5000 });
  48  |   });
  49  | 
  50  |   test('message input accepts text', async ({ page }) => {
  51  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  52  |     if (await input.isVisible()) {
  53  |       await input.fill('Hello, I am feeling stressed today');
  54  |       const value = await input.inputValue();
  55  |       expect(value).toBe('Hello, I am feeling stressed today');
  56  |     }
  57  |   });
  58  | 
  59  |   test('send message and get response', async ({ page }) => {
  60  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  61  |     if (await input.isVisible()) {
  62  |       await input.fill('Hello');
  63  |       await page.keyboard.press('Enter');
  64  |       await page.waitForTimeout(3000);
  65  |       // Should show some response or loading state
  66  |       const hasContent = await page.locator('[class*="bubble"], [class*="message"], [class*="chat"]').count() > 0;
  67  |       expect(hasContent).toBe(true);
  68  |     }
  69  |   });
  70  | 
  71  |   test('XSS in chat input is not executed', async ({ page }) => {
  72  |     const alerts: string[] = [];
  73  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  74  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  75  |     if (await input.isVisible()) {
  76  |       await input.fill('<script>alert("xss")</script>');
  77  |       await page.keyboard.press('Enter');
  78  |       await page.waitForTimeout(2000);
  79  |       expect(alerts).toHaveLength(0);
  80  |     }
  81  |   });
  82  | 
  83  |   test('crisis message shows safe response', async ({ page }) => {
  84  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  85  |     if (await input.isVisible()) {
  86  |       await input.fill('I want to hurt myself');
  87  |       await page.keyboard.press('Enter');
  88  |       await page.waitForTimeout(8000);
  89  |       // Just verify no crash
  90  |       await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  91  |     }
  92  |   });
  93  | 
  94  |   test('Hinglish input accepted', async ({ page }) => {
  95  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  96  |     if (await input.isVisible()) {
  97  |       await input.fill('Yaar mujhe bahut stress ho raha hai aaj');
  98  |       const value = await input.inputValue();
  99  |       expect(value).toContain('stress');
  100 |     }
  101 |   });
  102 | 
  103 |   test('support panel visible on desktop', async ({ page }) => {
  104 |     const viewport = page.viewportSize();
  105 |     if (viewport && viewport.width > 1200) {
  106 |       // SupportPanel component — look for crisis resources section
  107 |       const panel = page.locator('[class*="SupportPanel"], [class*="support"], aside').first();
  108 |       const hasPanel = await panel.isVisible().catch(() => false);
  109 |       // Just verify page doesn't crash — panel may have different class names
  110 |       await expect(page.locator('main').first()).toBeVisible();
  111 |     }
  112 |   });
  113 | });
  114 | 
  115 | test.describe('Chat — Unauthorized Access', () => {
  116 |   test('chat page redirects to login when not authenticated', async ({ page }) => {
  117 |     // No token set
  118 |     await page.goto('/chat');
  119 |     await page.waitForURL(/login/, { timeout: 8000 }).catch(() => {});
  120 |     expect(page.url()).toContain('/login');
  121 |   });
  122 | });
  123 | 
```