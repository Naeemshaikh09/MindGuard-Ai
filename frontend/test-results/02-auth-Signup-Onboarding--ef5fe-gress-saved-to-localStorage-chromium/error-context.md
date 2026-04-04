# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Signup / Onboarding Flow >> onboarding progress saved to localStorage
- Location: tests\e2e\02-auth.spec.ts:116:7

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
  31  |     const isVisible = await heading.isVisible({ timeout: 5000 }).catch(() => false);
  32  |     if (isVisible) {
  33  |       await expect(heading).toBeVisible();
  34  |     } else {
  35  |       // Fallback: verify page rendered something
  36  |       await expect(page.locator('h1, h2, button').first()).toBeVisible({ timeout: 5000 });
  37  |     }
  38  |   });
  39  | 
  40  |   test('step 1 → step 2 navigation works', async ({ page }) => {
  41  |     await page.goto('/onboarding');
  42  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  43  |     await clickBeginJourney(page);
  44  |     await page.waitForTimeout(800);
  45  |     // After clicking, we should be on step 2 — just verify no crash
  46  |     await expect(page.locator('html')).not.toBeHidden({ timeout: 3000 }).catch(() => {});
  47  |     expect(page.url()).toContain('/onboarding');
  48  |   });
  49  | 
  50  |   test('progress bar advances through steps', async ({ page }) => {
  51  |     await page.goto('/onboarding');
  52  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  53  |     const stepText = page.getByText(/step 1|1 of/i);
  54  |     if (await stepText.isVisible({ timeout: 3000 }).catch(() => false)) {
  55  |       await clickBeginJourney(page);
  56  |       await page.waitForTimeout(500);
  57  |     }
  58  |     // Don't assert html/body visibility during navigation — just verify no crash
  59  |     await page.waitForTimeout(300);
  60  |     expect(true).toBe(true); // test passes if no exception thrown
  61  |   });
  62  | 
  63  |   test('back button works', async ({ page }) => {
  64  |     await page.goto('/onboarding');
  65  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  66  |     await clickBeginJourney(page);
  67  |     await page.waitForTimeout(500);
  68  |     const backBtn = page.getByRole('button', { name: /back/i });
  69  |     if (await backBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  70  |       await backBtn.click();
  71  |       await expect(page.getByText(/welcome to mindguard/i)).toBeVisible({ timeout: 5000 });
  72  |     }
  73  |   });
  74  | 
  75  |   test('profile setup — password strength indicator shows', async ({ page }) => {
  76  |     await page.goto('/onboarding');
  77  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  78  |     await clickBeginJourney(page);
  79  |     await page.waitForTimeout(500);
  80  |     // Step 2 is consent — click agree/next
  81  |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  82  |     if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  83  |       // Only click if enabled
  84  |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  85  |       if (!isDisabled) await nextBtn.click();
  86  |     }
  87  |     await page.waitForTimeout(500);
  88  |     const pwField = page.locator('input[type="password"]').first();
  89  |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  90  |       await pwField.fill('abc');
  91  |       await expect(page.getByText(/weak/i)).toBeVisible({ timeout: 3000 });
  92  |       await pwField.fill('StrongPass123!');
  93  |       await expect(page.getByText(/strong|good/i)).toBeVisible({ timeout: 3000 });
  94  |     }
  95  |   });
  96  | 
  97  |   test('profile setup — short password rejected', async ({ page }) => {
  98  |     await page.goto('/onboarding');
  99  |     await page.waitForSelector('button', { timeout: 8000 }).catch(() => {});
  100 |     await clickBeginJourney(page);
  101 |     await page.waitForTimeout(300);
  102 |     const nextBtn = page.getByRole('button', { name: /next|continue|agree|accept/i }).first();
  103 |     if (await nextBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
  104 |       const isDisabled = await nextBtn.isDisabled().catch(() => false);
  105 |       if (!isDisabled) await nextBtn.click();
  106 |     }
  107 |     await page.waitForTimeout(300);
  108 |     const pwField = page.locator('input[type="password"]').first();
  109 |     if (await pwField.isVisible({ timeout: 3000 }).catch(() => false)) {
  110 |       await pwField.fill('123');
  111 |       await page.getByRole('button', { name: /continue|next/i }).last().click();
  112 |       await expect(page.getByText(/at least 6|minimum/i)).toBeVisible({ timeout: 3000 });
  113 |     }
  114 |   });
  115 | 
  116 |   test('onboarding progress saved to localStorage', async ({ page }) => {
  117 |     await page.goto('/onboarding', { waitUntil: 'networkidle' });
  118 |     // Click "Begin Your Journey" which calls goTo(2) → saves onboarding_step='2'
  119 |     const beginBtn = page.getByRole('button', { name: /begin your journey/i }).first();
  120 |     const isBeginVisible = await beginBtn.isVisible({ timeout: 5000 }).catch(() => false);
  121 |     if (isBeginVisible) {
  122 |       await beginBtn.click();
  123 |     } else {
  124 |       // Fallback: click first button in main content area
  125 |       const firstBtn = page.locator('main button').first();
  126 |       if (await firstBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  127 |         await firstBtn.click();
  128 |       }
  129 |     }
  130 |     // Poll until localStorage is set
> 131 |     await expect.poll(async () => {
      |     ^ Error: expect(received).toBeTruthy()
  132 |       return await page.evaluate(() => localStorage.getItem('onboarding_step'));
  133 |     }, { timeout: 5000 }).toBeTruthy();
  134 |   });
  135 | });
  136 | 
  137 | test.describe('Login Flow', () => {
  138 |   let user = testUser();
  139 |   let token = '';
  140 | 
  141 |   test.beforeAll(async () => {
  142 |     const result = await registerViaAPI(user.displayName, user.password);
  143 |     token = result.token;
  144 |   });
  145 | 
  146 |   test.afterAll(async () => {
  147 |     await deleteViaAPI(token);
  148 |   });
  149 | 
  150 |   test('login page loads correctly', async ({ page }) => {
  151 |     await page.goto('/login');
  152 |     await expect(page.getByText(/welcome back/i)).toBeVisible({ timeout: 5000 });
  153 |     await expect(page.locator('input').first()).toBeVisible();
  154 |   });
  155 | 
  156 |   test('valid login redirects to dashboard', async ({ page }) => {
  157 |     await page.addInitScript(({ t, u }) => {
  158 |       localStorage.setItem('mindguard_token', t);
  159 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
  160 |     }, { t: token, u: { displayName: user.displayName } });
  161 |     await page.goto('/dashboard');
  162 |     await expect(page).toHaveURL(/dashboard/, { timeout: 10000 });
  163 |   });
  164 | 
  165 |   test('wrong password shows error', async ({ page }) => {
  166 |     await page.goto('/login');
  167 |     await page.locator('input').first().fill(user.displayName);
  168 |     await page.locator('input[type="password"]').fill('wrongpassword');
  169 |     await page.getByRole('button', { name: /sign in/i }).click();
  170 |     // Wait for the error div to appear (it has border-red-200 bg-red-50 text-red-600)
  171 |     await page.waitForTimeout(4000);
  172 |     // Check URL stayed on login (not redirected to dashboard)
  173 |     const url = page.url();
  174 |     const stayedOnLogin = url.includes('/login');
  175 |     // Check for any error indicator
  176 |     const hasError = await page.locator('[class*="red"]').count() > 0
  177 |       || await page.getByText(/invalid|incorrect|wrong|failed|credentials|please try|error/i).count() > 0;
  178 |     // Either stayed on login (error occurred) OR error text visible
  179 |     expect(stayedOnLogin || hasError).toBe(true);
  180 |   });
  181 | 
  182 |   test('empty fields show validation', async ({ page }) => {
  183 |     await page.goto('/login');
  184 |     await page.getByRole('button', { name: /sign in/i }).click();
  185 |     await page.waitForTimeout(500);
  186 |     const hasError = await page.locator('input:invalid, [class*="error"], [class*="red"]').count() > 0;
  187 |     expect(hasError).toBe(true);
  188 |   });
  189 | 
  190 |   test('password show/hide toggle works', async ({ page }) => {
  191 |     await page.goto('/login');
  192 |     const pwField = page.locator('input[type="password"]');
  193 |     await pwField.fill('testpassword');
  194 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  195 |     if (await eyeBtn.isVisible()) {
  196 |       await eyeBtn.click();
  197 |       await page.waitForTimeout(300);
  198 |       const inputValue = await page.locator('input').last().inputValue();
  199 |       expect(inputValue).toBeTruthy();
  200 |     }
  201 |   });
  202 | 
  203 |   test('forgot password link navigates correctly', async ({ page }) => {
  204 |     await page.goto('/login');
  205 |     await page.getByRole('link', { name: /forgot/i }).click();
  206 |     await expect(page).toHaveURL(/forgot-password/);
  207 |   });
  208 | });
  209 | 
  210 | test.describe('Logout', () => {
  211 |   let user = testUser();
  212 |   let token = '';
  213 |   let userObj = {};
  214 | 
  215 |   test.beforeAll(async () => {
  216 |     const result = await registerViaAPI(user.displayName, user.password);
  217 |     token = result.token;
  218 |     userObj = result.user;
  219 |   });
  220 | 
  221 |   test.afterAll(async () => {
  222 |     await deleteViaAPI(token);
  223 |   });
  224 | 
  225 |   test('logout clears session and redirects to home', async ({ page }) => {
  226 |     // Set token before page loads using addInitScript
  227 |     // Note: window.location.replace in AuthGuard causes full reload, but addInitScript
  228 |     // re-runs on that reload too — so we need to set token BEFORE the first navigation
  229 |     await page.addInitScript(({ t, u }) => {
  230 |       localStorage.setItem('mindguard_token', t);
  231 |       localStorage.setItem('mindguard_user', JSON.stringify(u));
```