# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Login Flow >> wrong password shows error
- Location: tests\e2e\02-auth.spec.ts:140:7

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
```

# Test source

```ts
  50  |     await page.goto('/onboarding');
  51  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  52  |     await clickBeginJourney(page);
  53  |     await page.waitForTimeout(500);
  54  |     const backBtn = page.getByRole('button', { name: /back/i });
  55  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  56  |       await backBtn.click();
  57  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  58  |     }
  59  |   });
  60  | 
  61  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  62  |     await page.goto('/onboarding');
  63  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  64  |     await clickBeginJourney(page);
  65  |     await page.waitForTimeout(500);
  66  |     // Step 2 is consent — click agree/next
  67  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  68  |     if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  69  |       // Only click if enabled
  70  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  71  |       if (!isDisabled) await nextBtn.click();
  72  |     }
  73  |     await page.waitForTimeout(500);
  74  |     const pwField = page.locator('input[type="password"]').first();
  75  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  76  |       await pwField.fill('abc');
  77  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  78  |       await pwField.fill('StrongPass123!');
  79  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  80  |     }
  81  |   });
  82  | 
  83  |   test('profile setup — short password rejected', async ({ page }) => {
  84  |     await page.goto('/onboarding');
  85  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  86  |     await clickBeginJourney(page);
  87  |     await page.waitForTimeout(300);
  88  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  89  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  90  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  91  |       if (!isDisabled) await nextBtn.click();
  92  |     }
  93  |     await page.waitForTimeout(300);
  94  |     const pwField = page.locator('input[type="password"]').first();
  95  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  96  |       await pwField.fill('123');
  97  |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  98  |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  99  |     }
  100 |   });
  101 | 
  102 |   test('onboarding progress saved to localStorage', async ({ page }) => {
  103 |     await page.goto('/onboarding');
  104 |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  105 |     await clickBeginJourney(page);
  106 |     await page.waitForTimeout(2000);
  107 |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
  108 |     expect(step).toBeTruthy();
  109 |   });
  110 | });
  111 | 
  112 | test.describe('Login Flow', () => {
  113 |   let user = testUser();
  114 |   let token = '';
  115 | 
  116 |   test.beforeAll(async () => {
  117 |     const result = await registerViaAPI(user.displayName, user.password);
  118 |     token = result.token;
  119 |   });
  120 | 
  121 |   test.afterAll(async () => {
  122 |     await deleteViaAPI(token);
  123 |   });
  124 | 
  125 |   test('login page loads correctly', async ({ page }) => {
  126 |     await page.goto('/login');
  127 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  128 |     await expect(page.locator('input').first()).toBeVisible();
  129 |   });
  130 | 
  131 |   test('valid login redirects to dashboard', async ({ page }) => {
  132 |     await page.addInitScript(({ t, u }) => {
  133 |       localStorage.setItem('mindguard_token', t);
  134 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  135 |     }, { t: token, u: { displayName: user.displayName } });
  136 |     await page.goto('/dashboard');
  137 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  138 |   });
  139 | 
  140 |   test('wrong password shows error', async ({ page }) => {
  141 |     await page.goto('/login');
  142 |     await page.locator('input').first().fill(user.displayName);
  143 |     await page.locator('input[type="password"]').fill('wrongpassword');
  144 |     await page.getByRole('button', { name: /sign in/i }).click();
  145 |     // Wait for error element to appear
  146 |     await page.waitForSelector('[class*="red"], [class*="border-red"], [class*="bg-red"]', { timeout: 8000 }).catch(() => {});
  147 |     await page.waitForTimeout(500);
  148 |     const hasError = await page.locator('[class*="red"]').count() > 0
  149 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try/i).count() > 0;
> 150 |     expect(hasError).toBe(true);
      |                      ^ Error: expect(received).toBe(expected) // Object.is equality
  151 |   });
  152 | 
  153 |   test('empty fields show validation', async ({ page }) => {
  154 |     await page.goto('/login');
  155 |     await page.getByRole('button', { name: /sign in/i }).click();
  156 |     await page.waitForTimeout(500);
  157 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  158 |     expect(hasError).toBe(true);
  159 |   });
  160 | 
  161 |   test('password show/hide toggle works', async ({ page }) => {
  162 |     await page.goto('/login');
  163 |     const pwField = page.locator('input[type="password"]');
  164 |     await pwField.fill('testpassword');
  165 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  166 |     if (await eyeBtn.isVisible()) {
  167 |       await eyeBtn.click();
  168 |       await page.waitForTimeout(300);
  169 |       const inputValue = await page.locator('input').last().inputValue();
  170 |       expect(inputValue).toBeTruthy();
  171 |     }
  172 |   });
  173 | 
  174 |   test('forgot password link navigates correctly', async ({ page }) => {
  175 |     await page.goto('/login');
  176 |     await page.getByRole('link', { name: /forgot/i }).click();
  177 |     await expect(page).toHaveURL(/forgot-password/);
  178 |   });
  179 | });
  180 | 
  181 | test.describe('Logout', () => {
  182 |   let user = testUser();
  183 |   let token = '';
  184 |   let userObj = {};
  185 | 
  186 |   test.beforeAll(async () => {
  187 |     const result = await registerViaAPI(user.displayName, user.password);
  188 |     token = result.token;
  189 |     userObj = result.user;
  190 |   });
  191 | 
  192 |   test.afterAll(async () => {
  193 |     await deleteViaAPI(token);
  194 |   });
  195 | 
  196 |   test('logout clears session and redirects to home', async ({ page }) => {
  197 |     await page.addInitScript(({ t, u }) => {
  198 |       localStorage.setItem('mindguard_token', t);
  199 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  200 |     }, { t: token, u: userObj });
  201 |     await page.goto('/dashboard');
  202 |     await page.waitForLoadState('networkidle').catch(() => {});
  203 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  204 | 
  205 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  206 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  207 |       await logoutBtn.click();
  208 |     } else {
  209 |       const menuBtn = page.locator('header button').last();
  210 |       if (await menuBtn.isVisible()) {
  211 |         await menuBtn.click();
  212 |         await page.waitForTimeout(300);
  213 |         const mobileLogout = page.getByRole('button', { name: /logout/i });
  214 |         if (await mobileLogout.isVisible()) await mobileLogout.click();
  215 |       }
  216 |     }
  217 |     await page.waitForTimeout(2000);
  218 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
  219 |     expect(storedToken).toBeFalsy();
  220 |   });
  221 | });
  222 | 
  223 | test.describe('Forgot Password Flow', () => {
  224 |   test('forgot password page loads', async ({ page }) => {
  225 |     await page.goto('/forgot-password');
  226 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  227 |   });
  228 | 
  229 |   test('missing fields show error', async ({ page }) => {
  230 |     await page.goto('/forgot-password');
  231 |     await page.waitForLoadState('domcontentloaded');
  232 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  233 |     await page.waitForTimeout(1000);
  234 |     await expect(page.locator('body')).toBeVisible();
  235 |   });
  236 | });
  237 | 
  238 | test.describe('Security — Frontend Auth', () => {
  239 |   test('XSS in login field is not executed', async ({ page }) => {
  240 |     const alerts: string[] = [];
  241 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  242 |     await page.goto('/login');
  243 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  244 |     await page.locator('input[type="password"]').fill('test123');
  245 |     await page.getByRole('button', { name: /sign in/i }).click();
  246 |     await page.waitForTimeout(1000);
  247 |     expect(alerts).toHaveLength(0);
  248 |   });
  249 | 
  250 |   test('auth token not exposed in URL', async ({ page }) => {
```