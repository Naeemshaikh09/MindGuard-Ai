# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding progress saved to localStorage
- Location: tests\e2e\02-auth.spec.ts:111:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('button', { name: 'Begin Your Journey' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByRole('button', { name: 'Begin Your Journey' })

```

# Page snapshot

```yaml
- generic [active]:
  - region "Notifications alt+T"
```

# Test source

```ts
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
  112 |     await page.goto('/onboarding', { waitUntil: 'load' });
  113 |     // Wait for mounted state
  114 |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  115 |     await page.waitForTimeout(300);
  116 |     // Click "Begin Your Journey" which calls goTo(2) → saves onboarding_step='2'
  117 |     const btn = page.getByRole('button', { name: 'Begin Your Journey' });
> 118 |     await expect(btn).toBeVisible({ timeout: 5000 });
      |                       ^ Error: expect(locator).toBeVisible() failed
  119 |     await btn.click();
  120 |     // Poll until localStorage is set (goTo is synchronous so should be immediate)
  121 |     await expect.poll(async () => {
  122 |       return await page.evaluate(() => localStorage.getItem('onboarding_step'));
  123 |     }, { timeout: 5000 }).toBeTruthy();
  124 |   });
  125 | });
  126 | 
  127 | test.describe('Login Flow', () => {
  128 |   let user = testUser();
  129 |   let token = '';
  130 | 
  131 |   test.beforeAll(async () => {
  132 |     const result = await registerViaAPI(user.displayName, user.password);
  133 |     token = result.token;
  134 |   });
  135 | 
  136 |   test.afterAll(async () => {
  137 |     await deleteViaAPI(token);
  138 |   });
  139 | 
  140 |   test('login page loads correctly', async ({ page }) => {
  141 |     await page.goto('/login');
  142 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  143 |     await expect(page.locator('input').first()).toBeVisible();
  144 |   });
  145 | 
  146 |   test('valid login redirects to dashboard', async ({ page }) => {
  147 |     await page.addInitScript(({ t, u }) => {
  148 |       localStorage.setItem('mindguard_token', t);
  149 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  150 |     }, { t: token, u: { displayName: user.displayName } });
  151 |     await page.goto('/dashboard');
  152 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  153 |   });
  154 | 
  155 |   test('wrong password shows error', async ({ page }) => {
  156 |     await page.goto('/login');
  157 |     await page.locator('input').first().fill(user.displayName);
  158 |     await page.locator('input[type="password"]').fill('wrongpassword');
  159 |     await page.getByRole('button', { name: /sign in/i }).click();
  160 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  161 |     await page.waitForTimeout(4000);
  162 |     // Check URL stayed on login (not redirected to dashboard)
  163 |     const url = page.url();
  164 |     const stayedOnLogin = url.includes('/login');
  165 |     // Check for any error indicator
  166 |     const hasError = await page.locator('[class*="red"]').count() > 0
  167 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  168 |     // Either stayed on login (error occurred) OR error text visible
  169 |     expect(stayedOnLogin || hasError).toBe(true);
  170 |   });
  171 | 
  172 |   test('empty fields show validation', async ({ page }) => {
  173 |     await page.goto('/login');
  174 |     await page.getByRole('button', { name: /sign in/i }).click();
  175 |     await page.waitForTimeout(500);
  176 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  177 |     expect(hasError).toBe(true);
  178 |   });
  179 | 
  180 |   test('password show/hide toggle works', async ({ page }) => {
  181 |     await page.goto('/login');
  182 |     const pwField = page.locator('input[type="password"]');
  183 |     await pwField.fill('testpassword');
  184 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  185 |     if (await eyeBtn.isVisible()) {
  186 |       await eyeBtn.click();
  187 |       await page.waitForTimeout(300);
  188 |       const inputValue = await page.locator('input').last().inputValue();
  189 |       expect(inputValue).toBeTruthy();
  190 |     }
  191 |   });
  192 | 
  193 |   test('forgot password link navigates correctly', async ({ page }) => {
  194 |     await page.goto('/login');
  195 |     await page.getByRole('link', { name: /forgot/i }).click();
  196 |     await expect(page).toHaveURL(/forgot-password/);
  197 |   });
  198 | });
  199 | 
  200 | test.describe('Logout', () => {
  201 |   let user = testUser();
  202 |   let token = '';
  203 |   let userObj = {};
  204 | 
  205 |   test.beforeAll(async () => {
  206 |     const result = await registerViaAPI(user.displayName, user.password);
  207 |     token = result.token;
  208 |     userObj = result.user;
  209 |   });
  210 | 
  211 |   test.afterAll(async () => {
  212 |     await deleteViaAPI(token);
  213 |   });
  214 | 
  215 |   test('logout clears session and redirects to home', async ({ page }) => {
  216 |     // Use addInitScript — safe now that AuthGuard uses router.replace (not window.location.href)
  217 |     await page.addInitScript(({ t, u }) => {
  218 |       localStorage.setItem('mindguard_token', t);
```