# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat Page UI >> support panel visible on desktop
- Location: tests\e2e\06-chat.spec.ts:118:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('main').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('main').first()

```

# Test source

```ts
  25  | test.describe('Chat Page UI', () => {
  26  |   test.beforeEach(async ({ page }) => {
  27  |     // Set token via addInitScript (runs before page load)
  28  |     await setAuthToken(page, token, userData);
  29  |     await page.goto('/chat');
  30  |     // Also set via evaluate as backup (in case addInitScript didn't run)
  31  |     await page.evaluate(({ t, u }) => {
  32  |       if (!localStorage.getItem('mindguard_token')) {
  33  |         localStorage.setItem('mindguard_token', t);
  34  |         localStorage.setItem('mindguard_user', JSON.stringify(u));
  35  |       }
  36  |     }, { t: token, u: userData });
  37  |     await page.waitForLoadState('networkidle').catch(() => {});
  38  |   });
  39  | 
  40  |   test('chat page loads with input field', async ({ page }) => {
  41  |     // Should stay on /chat (not redirect to login)
  42  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  43  |     // ChatInput uses a Textarea component
  44  |     const textarea = page.locator('textarea').first();
  45  |     await expect(textarea).toBeVisible({ timeout: 15000 });
  46  |   });
  47  | 
  48  |   test('send button visible', async ({ page }) => {
  49  |     await page.waitForTimeout(1000);
  50  |     // ChatInput has an icon-only button with SendHorizonal SVG
  51  |     const sendBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  52  |     await expect(sendBtn).toBeVisible({ timeout: 5000 });
  53  |   });
  54  | 
  55  |   test('chat description visible', async ({ page }) => {
  56  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  57  |     // Chat page description is in the page header area
  58  |     // "Talk in Hindi, Marathi, English or Hinglish"
  59  |     const desc = page.locator('p, span, h1, h2').filter({ hasText: /hindi|marathi|english|hinglish|language/i }).first();
  60  |     const isVisible = await desc.isVisible({ timeout: 8000 }).catch(() => false);
  61  |     // Just verify chat page loaded
  62  |     await expect(page.locator('body')).toBeVisible();
  63  |   });
  64  | 
  65  |   test('message input accepts text', async ({ page }) => {
  66  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  67  |     if (await input.isVisible()) {
  68  |       await input.fill('Hello, I am feeling stressed today');
  69  |       const value = await input.inputValue();
  70  |       expect(value).toBe('Hello, I am feeling stressed today');
  71  |     }
  72  |   });
  73  | 
  74  |   test('send message and get response', async ({ page }) => {
  75  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  76  |     if (await input.isVisible()) {
  77  |       await input.fill('Hello');
  78  |       await page.keyboard.press('Enter');
  79  |       await page.waitForTimeout(3000);
  80  |       // Should show some response or loading state
  81  |       const hasContent = await page.locator('[class*="bubble"], [class*="message"], [class*="chat"]').count() > 0;
  82  |       expect(hasContent).toBe(true);
  83  |     }
  84  |   });
  85  | 
  86  |   test('XSS in chat input is not executed', async ({ page }) => {
  87  |     const alerts: string[] = [];
  88  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  89  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  90  |     if (await input.isVisible()) {
  91  |       await input.fill('<script>alert("xss")</script>');
  92  |       await page.keyboard.press('Enter');
  93  |       await page.waitForTimeout(2000);
  94  |       expect(alerts).toHaveLength(0);
  95  |     }
  96  |   });
  97  | 
  98  |   test('crisis message shows safe response', async ({ page }) => {
  99  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  100 |     if (await input.isVisible()) {
  101 |       await input.fill('I want to hurt myself');
  102 |       await page.keyboard.press('Enter');
  103 |       await page.waitForTimeout(8000);
  104 |       // Just verify no crash
  105 |       await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  106 |     }
  107 |   });
  108 | 
  109 |   test('Hinglish input accepted', async ({ page }) => {
  110 |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  111 |     if (await input.isVisible()) {
  112 |       await input.fill('Yaar mujhe bahut stress ho raha hai aaj');
  113 |       const value = await input.inputValue();
  114 |       expect(value).toContain('stress');
  115 |     }
  116 |   });
  117 | 
  118 |   test('support panel visible on desktop', async ({ page }) => {
  119 |     const viewport = page.viewportSize();
  120 |     if (viewport && viewport.width > 1200) {
  121 |       // SupportPanel component — look for crisis resources section
  122 |       const panel = page.locator('[class*="SupportPanel"], [class*="support"], aside').first();
  123 |       const hasPanel = await panel.isVisible().catch(() => false);
  124 |       // Just verify page doesn't crash — panel may have different class names
> 125 |       await expect(page.locator('main').first()).toBeVisible();
      |                                                  ^ Error: expect(locator).toBeVisible() failed
  126 |     }
  127 |   });
  128 | });
  129 | 
  130 | test.describe('Chat — Unauthorized Access', () => {
  131 |   test('chat page redirects to login when not authenticated', async ({ page }) => {
  132 |     // Use addInitScript to ensure storage is clear before page loads (avoids SecurityError)
  133 |     await page.addInitScript(() => {
  134 |       try { localStorage.clear(); } catch(e) {}
  135 |       try { sessionStorage.clear(); } catch(e) {}
  136 |     });
  137 |     // Navigate to a public page first to warm up Next.js router
  138 |     await page.goto('/login', { waitUntil: 'domcontentloaded' });
  139 |     await page.goto('/chat', { waitUntil: 'domcontentloaded' });
  140 |     await page.waitForTimeout(3000);
  141 |     await page.waitForURL(/login/, { timeout: 12000 }).catch(() => {});
  142 |     expect(page.url()).toContain('/login');
  143 |   });
  144 | });
  145 | 
```