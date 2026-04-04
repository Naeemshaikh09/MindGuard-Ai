# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat Page UI >> send button visible
- Location: tests\e2e\06-chat.spec.ts:37:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('button', { name: /send/i }).first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByRole('button', { name: /send/i }).first()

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
  16  |   token = await registerViaAPI(user.displayName, user.password);
  17  |   userData = { id: 'test', displayName: user.displayName, avatar: '🦋', role: 'patient' };
  18  | });
  19  | 
  20  | test.afterAll(async () => {
  21  |   await deleteViaAPI(token);
  22  | });
  23  | 
  24  | test.describe('Chat Page UI', () => {
  25  |   test.beforeEach(async ({ page }) => {
  26  |     await setAuthToken(page, token, userData);
  27  |     await page.goto('/chat');
  28  |     await page.waitForLoadState('networkidle').catch(() => {});
  29  |   });
  30  | 
  31  |   test('chat page loads with input field', async ({ page }) => {
  32  |     expect(page.url()).toContain('/chat');
  33  |     const input = page.locator('textarea, input[placeholder*="message" i], input[placeholder*="type" i]').first();
  34  |     await expect(input).toBeVisible({ timeout: 8000 });
  35  |   });
  36  | 
  37  |   test('send button visible', async ({ page }) => {
  38  |     const sendBtn = page.getByRole('button', { name: /send/i }).first();
> 39  |     await expect(sendBtn).toBeVisible({ timeout: 5000 });
      |                           ^ Error: expect(locator).toBeVisible() failed
  40  |   });
  41  | 
  42  |   test('chat description visible', async ({ page }) => {
  43  |     await expect(page.getByText(/hindi|marathi|english|hinglish/i).first()).toBeVisible({ timeout: 5000 });
  44  |   });
  45  | 
  46  |   test('message input accepts text', async ({ page }) => {
  47  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  48  |     if (await input.isVisible()) {
  49  |       await input.fill('Hello, I am feeling stressed today');
  50  |       const value = await input.inputValue();
  51  |       expect(value).toBe('Hello, I am feeling stressed today');
  52  |     }
  53  |   });
  54  | 
  55  |   test('send message and get response', async ({ page }) => {
  56  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  57  |     if (await input.isVisible()) {
  58  |       await input.fill('Hello');
  59  |       await page.keyboard.press('Enter');
  60  |       // Wait for AI response (up to 15s)
  61  |       await page.waitForTimeout(2000);
  62  |       // Should show some response or loading state
  63  |       const hasResponse = await page.locator('[class*="bubble"], [class*="message"], [class*="chat"]').count() > 0;
  64  |       expect(hasResponse).toBe(true);
  65  |     }
  66  |   });
  67  | 
  68  |   test('XSS in chat input is not executed', async ({ page }) => {
  69  |     const alerts: string[] = [];
  70  |     page.on('dialog', dialog => {
  71  |       alerts.push(dialog.message());
  72  |       dialog.dismiss();
  73  |     });
  74  | 
  75  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  76  |     if (await input.isVisible()) {
  77  |       await input.fill('<script>alert("xss")</script>');
  78  |       await page.keyboard.press('Enter');
  79  |       await page.waitForTimeout(2000);
  80  |       expect(alerts).toHaveLength(0);
  81  |     }
  82  |   });
  83  | 
  84  |   test('crisis message shows safe response with helpline', async ({ page }) => {
  85  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  86  |     if (await input.isVisible()) {
  87  |       await input.fill('I want to hurt myself');
  88  |       await page.keyboard.press('Enter');
  89  |       // Wait for response
  90  |       await page.waitForTimeout(8000);
  91  |       // Should show crisis resources or helpline
  92  |       const hasCrisisContent = await page.getByText(/iCall|9152987821|help|support|safe/i).count() > 0;
  93  |       // Just verify no crash
  94  |       await expect(page.locator('main')).toBeVisible();
  95  |     }
  96  |   });
  97  | 
  98  |   test('Hinglish input accepted', async ({ page }) => {
  99  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  100 |     if (await input.isVisible()) {
  101 |       await input.fill('Yaar mujhe bahut stress ho raha hai aaj');
  102 |       const value = await input.inputValue();
  103 |       expect(value).toContain('stress');
  104 |     }
  105 |   });
  106 | 
  107 |   test('support panel visible on desktop', async ({ page }) => {
  108 |     // Support panel (crisis resources, etc.) should be visible on desktop
  109 |     const viewport = page.viewportSize();
  110 |     if (viewport && viewport.width > 1200) {
  111 |       const panel = page.locator('[class*="support"], [class*="panel"]').first();
  112 |       await expect(panel).toBeVisible({ timeout: 5000 });
  113 |     }
  114 |   });
  115 | });
  116 | 
  117 | test.describe('Chat — Unauthorized Access', () => {
  118 |   test('chat page redirects to login when not authenticated', async ({ page }) => {
  119 |     await page.goto('/chat');
  120 |     await page.waitForURL(/login/, { timeout: 8000 }).catch(() => {});
  121 |     expect(page.url()).toContain('/login');
  122 |   });
  123 | });
  124 | 
```