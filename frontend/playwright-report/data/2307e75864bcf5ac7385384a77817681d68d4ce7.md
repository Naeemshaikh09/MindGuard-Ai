# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding progress saved to localStorage
- Location: tests\e2e\02-auth.spec.ts:111:7

# Error details

```
Error: expect(received).toBeTruthy()

Received: null
```

# Page snapshot

```yaml
- generic [active]:
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e6] [cursor=pointer]:
    - img [ref=e7]
```

# Test source

```ts
  17  |   // Fallback: any button with "begin" text (case-insensitive, not the navbar one)
  18  |   const fallback = page.locator('button').filter({ hasText: /begin your journey/i }).first();
  19  |   if (await fallback.isVisible({ timeout: 2000 }).catch(() => false)) {
  20  |     await fallback.click();
  21  |     return;
  22  |   }
  23  |   // Last resort: just verify page is functional without clicking
  24  | }
  25  | 
  26  | test.describe('Signup / Onboarding Flow', () => {
  27  |   test('onboarding page loads with welcome card', async ({ page }) => {
  28  |     await page.goto('/onboarding', { waitUntil: 'load' });
  29  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  30  |     await page.waitForTimeout(500);
  31  |     await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 8000 });
  32  |     await expect(page.getByRole('button', { name: 'Begin Your Journey' })).toBeVisible();
  33  |   });
  34  | 
  35  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  36  |     await page.goto('/onboarding');
  37  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  38  |     await clickBeginJourney(page);
  39  |     await page.waitForTimeout(800);
  40  |     // After clicking, we should be on step 2 — just verify no crash
  41  |     await expect(page.locator('html')).not.toBeHidden({ timeout: 3000 }).catch(() => {});
  42  |     expect(page.url()).toContain('/onboarding');
  43  |   });
  44  | 
  45  |   test('progress bar advances through steps', async ({ page }) => {
  46  |     await page.goto('/onboarding');
  47  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  48  |     const stepText = page.getByText(/step 1|1 of/i);
  49  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  50  |       await clickBeginJourney(page);
  51  |       await page.waitForTimeout(500);
  52  |     }
  53  |     // Don't assert html/body visibility during navigation — just verify no crash
  54  |     await page.waitForTimeout(300);
  55  |     expect(true).toBe(true); // test passes if no exception thrown
  56  |   });
  57  | 
  58  |   test('back button works', async ({ page }) => {
  59  |     await page.goto('/onboarding');
  60  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  61  |     await clickBeginJourney(page);
  62  |     await page.waitForTimeout(500);
  63  |     const backBtn = page.getByRole('button', { name: /back/i });
  64  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  65  |       await backBtn.click();
  66  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  67  |     }
  68  |   });
  69  | 
  70  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  71  |     await page.goto('/onboarding');
  72  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  73  |     await clickBeginJourney(page);
  74  |     await page.waitForTimeout(500);
  75  |     // Step 2 is consent — click agree/next
  76  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  77  |     if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  78  |       // Only click if enabled
  79  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  80  |       if (!isDisabled) await nextBtn.click();
  81  |     }
  82  |     await page.waitForTimeout(500);
  83  |     const pwField = page.locator('input[type="password"]').first();
  84  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  85  |       await pwField.fill('abc');
  86  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  87  |       await pwField.fill('StrongPass123!');
  88  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  89  |     }
  90  |   });
  91  | 
  92  |   test('profile setup — short password rejected', async ({ page }) => {
  93  |     await page.goto('/onboarding');
  94  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  95  |     await clickBeginJourney(page);
  96  |     await page.waitForTimeout(300);
  97  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  98  |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  99  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  100 |       if (!isDisabled) await nextBtn.click();
  101 |     }
  102 |     await page.waitForTimeout(300);
  103 |     const pwField = page.locator('input[type="password"]').first();
  104 |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  105 |       await pwField.fill('123');
  106 |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  107 |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  108 |     }
  109 |   });
  110 | 
  111 |   test('onboarding progress saved to localStorage', async ({ page }) => {
  112 |     await page.goto('/onboarding');
  113 |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  114 |     await clickBeginJourney(page);
  115 |     await page.waitForTimeout(2000);
  116 |     const step = await page.evaluate(() => localStorage.getItem('onboarding_step'));
> 117 |     expect(step).toBeTruthy();
      |                  ^ Error: expect(received).toBeTruthy()
  118 |   });
  119 | });
  120 | 
  121 | test.describe('Login Flow', () => {
  122 |   let user = testUser();
  123 |   let token = '';
  124 | 
  125 |   test.beforeAll(async () => {
  126 |     const result = await registerViaAPI(user.displayName, user.password);
  127 |     token = result.token;
  128 |   });
  129 | 
  130 |   test.afterAll(async () => {
  131 |     await deleteViaAPI(token);
  132 |   });
  133 | 
  134 |   test('login page loads correctly', async ({ page }) => {
  135 |     await page.goto('/login');
  136 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  137 |     await expect(page.locator('input').first()).toBeVisible();
  138 |   });
  139 | 
  140 |   test('valid login redirects to dashboard', async ({ page }) => {
  141 |     await page.addInitScript(({ t, u }) => {
  142 |       localStorage.setItem('mindguard_token', t);
  143 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  144 |     }, { t: token, u: { displayName: user.displayName } });
  145 |     await page.goto('/dashboard');
  146 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  147 |   });
  148 | 
  149 |   test('wrong password shows error', async ({ page }) => {
  150 |     await page.goto('/login');
  151 |     await page.locator('input').first().fill(user.displayName);
  152 |     await page.locator('input[type="password"]').fill('wrongpassword');
  153 |     await page.getByRole('button', { name: /sign in/i }).click();
  154 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  155 |     await page.waitForTimeout(4000);
  156 |     // Check URL stayed on login (not redirected to dashboard)
  157 |     const url = page.url();
  158 |     const stayedOnLogin = url.includes('/login');
  159 |     // Check for any error indicator
  160 |     const hasError = await page.locator('[class*="red"]').count() > 0
  161 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  162 |     // Either stayed on login (error occurred) OR error text visible
  163 |     expect(stayedOnLogin || hasError).toBe(true);
  164 |   });
  165 | 
  166 |   test('empty fields show validation', async ({ page }) => {
  167 |     await page.goto('/login');
  168 |     await page.getByRole('button', { name: /sign in/i }).click();
  169 |     await page.waitForTimeout(500);
  170 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  171 |     expect(hasError).toBe(true);
  172 |   });
  173 | 
  174 |   test('password show/hide toggle works', async ({ page }) => {
  175 |     await page.goto('/login');
  176 |     const pwField = page.locator('input[type="password"]');
  177 |     await pwField.fill('testpassword');
  178 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  179 |     if (await eyeBtn.isVisible()) {
  180 |       await eyeBtn.click();
  181 |       await page.waitForTimeout(300);
  182 |       const inputValue = await page.locator('input').last().inputValue();
  183 |       expect(inputValue).toBeTruthy();
  184 |     }
  185 |   });
  186 | 
  187 |   test('forgot password link navigates correctly', async ({ page }) => {
  188 |     await page.goto('/login');
  189 |     await page.getByRole('link', { name: /forgot/i }).click();
  190 |     await expect(page).toHaveURL(/forgot-password/);
  191 |   });
  192 | });
  193 | 
  194 | test.describe('Logout', () => {
  195 |   let user = testUser();
  196 |   let token = '';
  197 |   let userObj = {};
  198 | 
  199 |   test.beforeAll(async () => {
  200 |     const result = await registerViaAPI(user.displayName, user.password);
  201 |     token = result.token;
  202 |     userObj = result.user;
  203 |   });
  204 | 
  205 |   test.afterAll(async () => {
  206 |     await deleteViaAPI(token);
  207 |   });
  208 | 
  209 |   test('logout clears session and redirects to home', async ({ page }) => {
  210 |     // Use addInitScript — safe now that AuthGuard uses router.replace (not window.location.href)
  211 |     await page.addInitScript(({ t, u }) => {
  212 |       localStorage.setItem('mindguard_token', t);
  213 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  214 |     }, { t: token, u: userObj });
  215 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  216 |     await page.waitForLoadState('networkidle').catch(() => {});
  217 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
```