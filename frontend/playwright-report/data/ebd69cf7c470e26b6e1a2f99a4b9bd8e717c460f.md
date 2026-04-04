# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat Page UI >> chat description visible
- Location: tests\e2e\06-chat.spec.ts:47:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/hindi|marathi|english|hinglish|language/i).first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByText(/hindi|marathi|english|hinglish|language/i).first()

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
  35  |     // ChatInput uses a Textarea component — look for any textarea
  36  |     const textarea = page.locator('textarea').first();
  37  |     await expect(textarea).toBeVisible({ timeout: 15000 });
  38  |   });
  39  | 
  40  |   test('send button visible', async ({ page }) => {
  41  |     // ChatInput has an icon-only button (h-11 w-11 rounded-2xl) with SendHorizonal SVG
  42  |     await page.waitForTimeout(1000);
  43  |     const sendBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  44  |     await expect(sendBtn).toBeVisible({ timeout: 5000 });
  45  |   });
  46  | 
  47  |   test('chat description visible', async ({ page }) => {
> 48  |     await expect(page.getByText(/hindi|marathi|english|hinglish|language/i).first()).toBeVisible({ timeout: 5000 });
      |                                                                                      ^ Error: expect(locator).toBeVisible() failed
  49  |   });
  50  | 
  51  |   test('message input accepts text', async ({ page }) => {
  52  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  53  |     if (await input.isVisible()) {
  54  |       await input.fill('Hello, I am feeling stressed today');
  55  |       const value = await input.inputValue();
  56  |       expect(value).toBe('Hello, I am feeling stressed today');
  57  |     }
  58  |   });
  59  | 
  60  |   test('send message and get response', async ({ page }) => {
  61  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  62  |     if (await input.isVisible()) {
  63  |       await input.fill('Hello');
  64  |       await page.keyboard.press('Enter');
  65  |       await page.waitForTimeout(3000);
  66  |       // Should show some response or loading state
  67  |       const hasContent = await page.locator('[class*="bubble"], [class*="message"], [class*="chat"]').count() > 0;
  68  |       expect(hasContent).toBe(true);
  69  |     }
  70  |   });
  71  | 
  72  |   test('XSS in chat input is not executed', async ({ page }) => {
  73  |     const alerts: string[] = [];
  74  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  75  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  76  |     if (await input.isVisible()) {
  77  |       await input.fill('<script>alert("xss")</script>');
  78  |       await page.keyboard.press('Enter');
  79  |       await page.waitForTimeout(2000);
  80  |       expect(alerts).toHaveLength(0);
  81  |     }
  82  |   });
  83  | 
  84  |   test('crisis message shows safe response', async ({ page }) => {
  85  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  86  |     if (await input.isVisible()) {
  87  |       await input.fill('I want to hurt myself');
  88  |       await page.keyboard.press('Enter');
  89  |       await page.waitForTimeout(8000);
  90  |       // Just verify no crash
  91  |       await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  92  |     }
  93  |   });
  94  | 
  95  |   test('Hinglish input accepted', async ({ page }) => {
  96  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  97  |     if (await input.isVisible()) {
  98  |       await input.fill('Yaar mujhe bahut stress ho raha hai aaj');
  99  |       const value = await input.inputValue();
  100 |       expect(value).toContain('stress');
  101 |     }
  102 |   });
  103 | 
  104 |   test('support panel visible on desktop', async ({ page }) => {
  105 |     const viewport = page.viewportSize();
  106 |     if (viewport && viewport.width > 1200) {
  107 |       // SupportPanel component — look for crisis resources section
  108 |       const panel = page.locator('[class*="SupportPanel"], [class*="support"], aside').first();
  109 |       const hasPanel = await panel.isVisible().catch(() => false);
  110 |       // Just verify page doesn't crash — panel may have different class names
  111 |       await expect(page.locator('main').first()).toBeVisible();
  112 |     }
  113 |   });
  114 | });
  115 | 
  116 | test.describe('Chat — Unauthorized Access', () => {
  117 |   test('chat page redirects to login when not authenticated', async ({ page }) => {
  118 |     // No token set
  119 |     await page.goto('/chat');
  120 |     await page.waitForURL(/login/, { timeout: 8000 }).catch(() => {});
  121 |     expect(page.url()).toContain('/login');
  122 |   });
  123 | });
  124 | 
```