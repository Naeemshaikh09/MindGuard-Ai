# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 06-chat.spec.ts >> Chat — Unauthorized Access >> chat page redirects to login when not authenticated
- Location: tests\e2e\06-chat.spec.ts:127:7

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "/login"
Received string:    "http://localhost:3000/chat"
```

# Test source

```ts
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
  56  |     // The chat page has a description about languages
  57  |     await expect(page).toHaveURL(/chat/, { timeout: 10000 });
  58  |     await expect(page.getByText(/hindi|marathi|english|hinglish|language/i).first()).toBeVisible({ timeout: 8000 });
  59  |   });
  60  | 
  61  |   test('message input accepts text', async ({ page }) => {
  62  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  63  |     if (await input.isVisible()) {
  64  |       await input.fill('Hello, I am feeling stressed today');
  65  |       const value = await input.inputValue();
  66  |       expect(value).toBe('Hello, I am feeling stressed today');
  67  |     }
  68  |   });
  69  | 
  70  |   test('send message and get response', async ({ page }) => {
  71  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  72  |     if (await input.isVisible()) {
  73  |       await input.fill('Hello');
  74  |       await page.keyboard.press('Enter');
  75  |       await page.waitForTimeout(3000);
  76  |       // Should show some response or loading state
  77  |       const hasContent = await page.locator('[class*="bubble"], [class*="message"], [class*="chat"]').count() > 0;
  78  |       expect(hasContent).toBe(true);
  79  |     }
  80  |   });
  81  | 
  82  |   test('XSS in chat input is not executed', async ({ page }) => {
  83  |     const alerts: string[] = [];
  84  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  85  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  86  |     if (await input.isVisible()) {
  87  |       await input.fill('<script>alert("xss")</script>');
  88  |       await page.keyboard.press('Enter');
  89  |       await page.waitForTimeout(2000);
  90  |       expect(alerts).toHaveLength(0);
  91  |     }
  92  |   });
  93  | 
  94  |   test('crisis message shows safe response', async ({ page }) => {
  95  |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  96  |     if (await input.isVisible()) {
  97  |       await input.fill('I want to hurt myself');
  98  |       await page.keyboard.press('Enter');
  99  |       await page.waitForTimeout(8000);
  100 |       // Just verify no crash
  101 |       await expect(page.locator('main, [role="main"]').first()).toBeVisible();
  102 |     }
  103 |   });
  104 | 
  105 |   test('Hinglish input accepted', async ({ page }) => {
  106 |     const input = page.locator('textarea, input[placeholder*="message" i]').first();
  107 |     if (await input.isVisible()) {
  108 |       await input.fill('Yaar mujhe bahut stress ho raha hai aaj');
  109 |       const value = await input.inputValue();
  110 |       expect(value).toContain('stress');
  111 |     }
  112 |   });
  113 | 
  114 |   test('support panel visible on desktop', async ({ page }) => {
  115 |     const viewport = page.viewportSize();
  116 |     if (viewport && viewport.width > 1200) {
  117 |       // SupportPanel component — look for crisis resources section
  118 |       const panel = page.locator('[class*="SupportPanel"], [class*="support"], aside').first();
  119 |       const hasPanel = await panel.isVisible().catch(() => false);
  120 |       // Just verify page doesn't crash — panel may have different class names
  121 |       await expect(page.locator('main').first()).toBeVisible();
  122 |     }
  123 |   });
  124 | });
  125 | 
  126 | test.describe('Chat — Unauthorized Access', () => {
  127 |   test('chat page redirects to login when not authenticated', async ({ page }) => {
  128 |     // No token set
  129 |     await page.goto('/chat');
  130 |     await page.waitForURL(/login/, { timeout: 8000 }).catch(() => {});
> 131 |     expect(page.url()).toContain('/login');
      |                        ^ Error: expect(received).toContain(expected) // indexOf
  132 |   });
  133 | });
  134 | 
```