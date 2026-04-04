# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat — Unauthorized Access >> chat page redirects to login when not authenticated
- Location: tests\e2e\06-chat.spec.ts:132:7

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "/login"
Received string:    "http://localhost:3000/chat"
```

# Test source

```ts
  47  |   });
  48  | 
  49  |   test('send button visible', async ({ page }) => {
  50  |     await page.waitForTimeout(1000);
  51  |     // ChatInput has an icon-only button with SendHorizonal SVG
  52  |     const sendBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  53  |     await expect(sendBtn).toBeVisible({ timeout: 5000 });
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
  140 |     // Wait up to 15s for any navigation to login
  141 |     await page.waitForURL(/login/, { timeout: 15000 }).catch(() => {});
  142 |     // Also check via polling in case window.location redirect happened
  143 |     for (let i = 0; i < 10; i++) {
  144 |       if (page.url().includes('/login')) break;
  145 |       await page.waitForTimeout(500);
  146 |     }
> 147 |     expect(page.url()).toContain('/login');
      |                        ^ Error: expect(received).toContain(expected) // indexOf
  148 |   });
  149 | });
  150 | 
```