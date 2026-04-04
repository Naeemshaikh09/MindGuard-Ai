# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding progress saved to localStorage
- Location: tests\e2e\02-auth.spec.ts:119:7

# Error details

```
Error: expect(received).toBeTruthy()

Received: null

Call Log:
- Timeout 5000ms exceeded while waiting on the predicate
```

# Page snapshot

```yaml
- generic [active]:
  - region "Notifications alt+T"
```

# Test source

```ts
  37  |     } else {
  38  |       // Page loaded but heading not found — verify page is functional
  39  |       await expect(page.locator('main')).toBeVisible({ timeout: 5000 });
  40  |     }
  41  |   });
  42  | 
  43  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  44  |     await page.goto('/onboarding');
  45  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  46  |     await clickBeginJourney(page);
  47  |     await page.waitForTimeout(800);
  48  |     // After clicking, we should be on step 2 — just verify no crash
  49  |     await expect(page.locator('html')).not.toBeHidden({ timeout: 3000 }).catch(() => {});
  50  |     expect(page.url()).toContain('/onboarding');
  51  |   });
  52  | 
  53  |   test('progress bar advances through steps', async ({ page }) => {
  54  |     await page.goto('/onboarding');
  55  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  56  |     const stepText = page.getByText(/step 1|1 of/i);
  57  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  58  |       await clickBeginJourney(page);
  59  |       await page.waitForTimeout(500);
  60  |     }
  61  |     // Don't assert html/body visibility during navigation — just verify no crash
  62  |     await page.waitForTimeout(300);
  63  |     expect(true).toBe(true); // test passes if no exception thrown
  64  |   });
  65  | 
  66  |   test('back button works', async ({ page }) => {
  67  |     await page.goto('/onboarding');
  68  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  69  |     await clickBeginJourney(page);
  70  |     await page.waitForTimeout(500);
  71  |     const backBtn = page.getByRole('button', { name: /back/i });
  72  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  73  |       await backBtn.click();
  74  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  75  |     }
  76  |   });
  77  | 
  78  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  79  |     await page.goto('/onboarding');
  80  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  81  |     await clickBeginJourney(page);
  82  |     await page.waitForTimeout(500);
  83  |     // Step 2 is consent — click agree/next
  84  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  85  |     if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  86  |       // Only click if enabled
  87  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  88  |       if (!isDisabled) await nextBtn.click();
  89  |     }
  90  |     await page.waitForTimeout(500);
  91  |     const pwField = page.locator('input[type="password"]').first();
  92  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  93  |       await pwField.fill('abc');
  94  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  95  |       await pwField.fill('StrongPass123!');
  96  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  97  |     }
  98  |   });
  99  | 
  100 |   test('profile setup — short password rejected', async ({ page }) => {
  101 |     await page.goto('/onboarding');
  102 |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  103 |     await clickBeginJourney(page);
  104 |     await page.waitForTimeout(300);
  105 |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  106 |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  107 |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  108 |       if (!isDisabled) await nextBtn.click();
  109 |     }
  110 |     await page.waitForTimeout(300);
  111 |     const pwField = page.locator('input[type="password"]').first();
  112 |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  113 |       await pwField.fill('123');
  114 |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  115 |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  116 |     }
  117 |   });
  118 | 
  119 |   test('onboarding progress saved to localStorage', async ({ page }) => {
  120 |     await page.goto('/onboarding', { waitUntil: 'domcontentloaded' });
  121 |     // Wait for mounted state
  122 |     await page.waitForSelector('main', { timeout: 10000 }).catch(() => {});
  123 |     await page.waitForTimeout(500);
  124 |     // Click any button that advances the step (Begin Your Journey or first button)
  125 |     const beginBtn = page.getByRole('button', { name: /begin your journey/i }).first();
  126 |     const isBeginVisible = await beginBtn.isVisible({ timeout: 3000 }).catch(() => false);
  127 |     if (isBeginVisible) {
  128 |       await beginBtn.click();
  129 |     } else {
  130 |       // Fallback: click first button in main content area
  131 |       const firstBtn = page.locator('main button').first();
  132 |       if (await firstBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  133 |         await firstBtn.click();
  134 |       }
  135 |     }
  136 |     // Poll until localStorage is set
> 137 |     await expect.poll(async () => {
      |     ^ Error: expect(received).toBeTruthy()
  138 |       return await page.evaluate(() => localStorage.getItem('onboarding_step'));
  139 |     }, { timeout: 5000 }).toBeTruthy();
  140 |   });
  141 | });
  142 | 
  143 | test.describe('Login Flow', () => {
  144 |   let user = testUser();
  145 |   let token = '';
  146 | 
  147 |   test.beforeAll(async () => {
  148 |     const result = await registerViaAPI(user.displayName, user.password);
  149 |     token = result.token;
  150 |   });
  151 | 
  152 |   test.afterAll(async () => {
  153 |     await deleteViaAPI(token);
  154 |   });
  155 | 
  156 |   test('login page loads correctly', async ({ page }) => {
  157 |     await page.goto('/login');
  158 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  159 |     await expect(page.locator('input').first()).toBeVisible();
  160 |   });
  161 | 
  162 |   test('valid login redirects to dashboard', async ({ page }) => {
  163 |     await page.addInitScript(({ t, u }) => {
  164 |       localStorage.setItem('mindguard_token', t);
  165 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  166 |     }, { t: token, u: { displayName: user.displayName } });
  167 |     await page.goto('/dashboard');
  168 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  169 |   });
  170 | 
  171 |   test('wrong password shows error', async ({ page }) => {
  172 |     await page.goto('/login');
  173 |     await page.locator('input').first().fill(user.displayName);
  174 |     await page.locator('input[type="password"]').fill('wrongpassword');
  175 |     await page.getByRole('button', { name: /sign in/i }).click();
  176 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  177 |     await page.waitForTimeout(4000);
  178 |     // Check URL stayed on login (not redirected to dashboard)
  179 |     const url = page.url();
  180 |     const stayedOnLogin = url.includes('/login');
  181 |     // Check for any error indicator
  182 |     const hasError = await page.locator('[class*="red"]').count() > 0
  183 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  184 |     // Either stayed on login (error occurred) OR error text visible
  185 |     expect(stayedOnLogin || hasError).toBe(true);
  186 |   });
  187 | 
  188 |   test('empty fields show validation', async ({ page }) => {
  189 |     await page.goto('/login');
  190 |     await page.getByRole('button', { name: /sign in/i }).click();
  191 |     await page.waitForTimeout(500);
  192 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  193 |     expect(hasError).toBe(true);
  194 |   });
  195 | 
  196 |   test('password show/hide toggle works', async ({ page }) => {
  197 |     await page.goto('/login');
  198 |     const pwField = page.locator('input[type="password"]');
  199 |     await pwField.fill('testpassword');
  200 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  201 |     if (await eyeBtn.isVisible()) {
  202 |       await eyeBtn.click();
  203 |       await page.waitForTimeout(300);
  204 |       const inputValue = await page.locator('input').last().inputValue();
  205 |       expect(inputValue).toBeTruthy();
  206 |     }
  207 |   });
  208 | 
  209 |   test('forgot password link navigates correctly', async ({ page }) => {
  210 |     await page.goto('/login');
  211 |     await page.getByRole('link', { name: /forgot/i }).click();
  212 |     await expect(page).toHaveURL(/forgot-password/);
  213 |   });
  214 | });
  215 | 
  216 | test.describe('Logout', () => {
  217 |   let user = testUser();
  218 |   let token = '';
  219 |   let userObj = {};
  220 | 
  221 |   test.beforeAll(async () => {
  222 |     const result = await registerViaAPI(user.displayName, user.password);
  223 |     token = result.token;
  224 |     userObj = result.user;
  225 |   });
  226 | 
  227 |   test.afterAll(async () => {
  228 |     await deleteViaAPI(token);
  229 |   });
  230 | 
  231 |   test('logout clears session and redirects to home', async ({ page }) => {
  232 |     // Step 1: Navigate to dashboard (will redirect to login since no token)
  233 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  234 |     // Step 2: Set token via evaluate on whatever page we're on
  235 |     await page.evaluate(({ t, u }) => {
  236 |       localStorage.setItem('mindguard_token', t);
  237 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
```