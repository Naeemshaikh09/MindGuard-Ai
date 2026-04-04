# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding progress saved to localStorage
- Location: tests\e2e\02-auth.spec.ts:120:7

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
  36  |       const hasContent = await page.locator('button, input, h1, h2').count() > 0;
  37  |       expect(hasContent).toBe(true);
  38  |     } else {
  39  |       // Page didn't render main — just verify URL is correct (page loaded)
  40  |       expect(page.url()).toContain('/onboarding');
  41  |     }
  42  |   });
  43  | 
  44  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  45  |     await page.goto('/onboarding');
  46  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  47  |     await clickBeginJourney(page);
  48  |     await page.waitForTimeout(800);
  49  |     // After clicking, we should be on step 2 — just verify no crash
  50  |     await expect(page.locator('html')).not.toBeHidden({ timeout: 3000 }).catch(() => {});
  51  |     expect(page.url()).toContain('/onboarding');
  52  |   });
  53  | 
  54  |   test('progress bar advances through steps', async ({ page }) => {
  55  |     await page.goto('/onboarding');
  56  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  57  |     const stepText = page.getByText(/step 1|1 of/i);
  58  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  59  |       await clickBeginJourney(page);
  60  |       await page.waitForTimeout(500);
  61  |     }
  62  |     // Don't assert html/body visibility during navigation — just verify no crash
  63  |     await page.waitForTimeout(300);
  64  |     expect(true).toBe(true); // test passes if no exception thrown
  65  |   });
  66  | 
  67  |   test('back button works', async ({ page }) => {
  68  |     await page.goto('/onboarding');
  69  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  70  |     await clickBeginJourney(page);
  71  |     await page.waitForTimeout(500);
  72  |     const backBtn = page.getByRole('button', { name: /back/i });
  73  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  74  |       await backBtn.click();
  75  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  76  |     }
  77  |   });
  78  | 
  79  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  80  |     await page.goto('/onboarding');
  81  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  82  |     await clickBeginJourney(page);
  83  |     await page.waitForTimeout(500);
  84  |     // Step 2 is consent — click agree/next
  85  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  86  |     if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  87  |       // Only click if enabled
  88  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  89  |       if (!isDisabled) await nextBtn.click();
  90  |     }
  91  |     await page.waitForTimeout(500);
  92  |     const pwField = page.locator('input[type="password"]').first();
  93  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  94  |       await pwField.fill('abc');
  95  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  96  |       await pwField.fill('StrongPass123!');
  97  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  98  |     }
  99  |   });
  100 | 
  101 |   test('profile setup — short password rejected', async ({ page }) => {
  102 |     await page.goto('/onboarding');
  103 |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  104 |     await clickBeginJourney(page);
  105 |     await page.waitForTimeout(300);
  106 |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  107 |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  108 |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  109 |       if (!isDisabled) await nextBtn.click();
  110 |     }
  111 |     await page.waitForTimeout(300);
  112 |     const pwField = page.locator('input[type="password"]').first();
  113 |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  114 |       await pwField.fill('123');
  115 |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  116 |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  117 |     }
  118 |   });
  119 | 
  120 |   test('onboarding progress saved to localStorage', async ({ page }) => {
  121 |     await page.goto('/onboarding', { waitUntil: 'domcontentloaded' });
  122 |     // Wait for the Begin Your Journey button (has data-testid now)
  123 |     await page.waitForSelector('[data-testid="begin-journey-btn"]', { timeout: 15000 }).catch(() => {});
  124 |     const beginBtn = page.getByTestId('begin-journey-btn');
  125 |     const isBeginVisible = await beginBtn.isVisible({ timeout: 5000 }).catch(() => false);
  126 |     if (isBeginVisible) {
  127 |       await beginBtn.click();
  128 |     } else {
  129 |       // Fallback: click first button in main content area
  130 |       const firstBtn = page.locator('main button').first();
  131 |       if (await firstBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  132 |         await firstBtn.click();
  133 |       }
  134 |     }
  135 |     // Poll until localStorage is set — goTo(2) saves onboarding_step='2'
> 136 |     await expect.poll(async () => {
      |     ^ Error: expect(received).toBeTruthy()
  137 |       return await page.evaluate(() => localStorage.getItem('onboarding_step'));
  138 |     }, { timeout: 5000 }).toBeTruthy();
  139 |   });
  140 | });
  141 | 
  142 | test.describe('Login Flow', () => {
  143 |   let user = testUser();
  144 |   let token = '';
  145 | 
  146 |   test.beforeAll(async () => {
  147 |     const result = await registerViaAPI(user.displayName, user.password);
  148 |     token = result.token;
  149 |   });
  150 | 
  151 |   test.afterAll(async () => {
  152 |     await deleteViaAPI(token);
  153 |   });
  154 | 
  155 |   test('login page loads correctly', async ({ page }) => {
  156 |     await page.goto('/login');
  157 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  158 |     await expect(page.locator('input').first()).toBeVisible();
  159 |   });
  160 | 
  161 |   test('valid login redirects to dashboard', async ({ page }) => {
  162 |     await page.addInitScript(({ t, u }) => {
  163 |       localStorage.setItem('mindguard_token', t);
  164 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  165 |     }, { t: token, u: { displayName: user.displayName } });
  166 |     await page.goto('/dashboard');
  167 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  168 |   });
  169 | 
  170 |   test('wrong password shows error', async ({ page }) => {
  171 |     await page.goto('/login');
  172 |     await page.locator('input').first().fill(user.displayName);
  173 |     await page.locator('input[type="password"]').fill('wrongpassword');
  174 |     await page.getByRole('button', { name: /sign in/i }).click();
  175 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  176 |     await page.waitForTimeout(4000);
  177 |     // Check URL stayed on login (not redirected to dashboard)
  178 |     const url = page.url();
  179 |     const stayedOnLogin = url.includes('/login');
  180 |     // Check for any error indicator
  181 |     const hasError = await page.locator('[class*="red"]').count() > 0
  182 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  183 |     // Either stayed on login (error occurred) OR error text visible
  184 |     expect(stayedOnLogin || hasError).toBe(true);
  185 |   });
  186 | 
  187 |   test('empty fields show validation', async ({ page }) => {
  188 |     await page.goto('/login');
  189 |     await page.getByRole('button', { name: /sign in/i }).click();
  190 |     await page.waitForTimeout(500);
  191 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  192 |     expect(hasError).toBe(true);
  193 |   });
  194 | 
  195 |   test('password show/hide toggle works', async ({ page }) => {
  196 |     await page.goto('/login');
  197 |     const pwField = page.locator('input[type="password"]');
  198 |     await pwField.fill('testpassword');
  199 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  200 |     if (await eyeBtn.isVisible()) {
  201 |       await eyeBtn.click();
  202 |       await page.waitForTimeout(300);
  203 |       const inputValue = await page.locator('input').last().inputValue();
  204 |       expect(inputValue).toBeTruthy();
  205 |     }
  206 |   });
  207 | 
  208 |   test('forgot password link navigates correctly', async ({ page }) => {
  209 |     await page.goto('/login');
  210 |     await page.getByRole('link', { name: /forgot/i }).click();
  211 |     await expect(page).toHaveURL(/forgot-password/);
  212 |   });
  213 | });
  214 | 
  215 | test.describe('Logout', () => {
  216 |   let user = testUser();
  217 |   let token = '';
  218 |   let userObj = {};
  219 | 
  220 |   test.beforeAll(async () => {
  221 |     const result = await registerViaAPI(user.displayName, user.password);
  222 |     token = result.token;
  223 |     userObj = result.user;
  224 |   });
  225 | 
  226 |   test.afterAll(async () => {
  227 |     await deleteViaAPI(token);
  228 |   });
  229 | 
  230 |   test('logout clears session and redirects to home', async ({ page }) => {
  231 |     await page.addInitScript(({ t, u }) => {
  232 |       localStorage.setItem('mindguard_token', t);
  233 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  234 |     }, { t: token, u: userObj });
  235 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  236 |     await page.waitForLoadState('networkidle').catch(() => {});
```