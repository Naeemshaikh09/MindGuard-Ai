# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Security — Frontend Auth >> session expired screen shown for invalid token
- Location: tests\e2e\02-auth.spec.ts:231:7

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "/login"
Received string:    "http://localhost:3000/dashboard"
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - button [ref=e4]:
      - img [ref=e5]
    - generic [ref=e8]:
      - img [ref=e10]
      - generic [ref=e13]:
        - paragraph [ref=e14]: Daily Mood Reminders
        - paragraph [ref=e15]: Get a gentle daily nudge to check in with your mood. Never miss a streak.
        - generic [ref=e16]:
          - button "Enable" [ref=e17]
          - button "Not now" [ref=e18]
  - main [ref=e19]:
    - generic [ref=e21]:
      - link "MindGuard AI" [ref=e22] [cursor=pointer]:
        - /url: /
        - img [ref=e24]
        - generic [ref=e28]: MindGuard AI
      - navigation [ref=e29]:
        - link "Dashboard" [ref=e30] [cursor=pointer]:
          - /url: /dashboard
        - link "Chat" [ref=e31] [cursor=pointer]:
          - /url: /chat
        - link "Journal" [ref=e32] [cursor=pointer]:
          - /url: /journal
        - link "Assessment" [ref=e33] [cursor=pointer]:
          - /url: /assessment
        - link "My Sessions" [ref=e34] [cursor=pointer]:
          - /url: /bookings
        - button "More" [ref=e36]:
          - text: More
          - img [ref=e37]
      - generic [ref=e39]:
        - combobox [ref=e40] [cursor=pointer]:
          - option "EN" [selected]
          - option "हि"
          - option "म"
        - button "Switch to dark mode" [ref=e41]:
          - img [ref=e42]
        - generic [ref=e44]:
          - link "Dashboard" [ref=e45] [cursor=pointer]:
            - /url: /dashboard
            - button "Dashboard" [ref=e46]:
              - img
              - text: Dashboard
          - link "Notifications" [ref=e47] [cursor=pointer]:
            - /url: /notifications
            - button "Notifications" [ref=e48]:
              - img
          - link "Search" [ref=e49] [cursor=pointer]:
            - /url: /search
            - button "Search" [ref=e50]:
              - img
          - link [ref=e51] [cursor=pointer]:
            - /url: /settings
            - button [ref=e52]:
              - img
          - button "Logout" [ref=e53]:
            - img
            - text: Logout
    - generic [ref=e55]:
      - generic [ref=e56]:
        - generic [ref=e57]:
          - paragraph [ref=e58]: Good evening
          - heading "🦋 Anonymous" [level=1] [ref=e59]
        - generic [ref=e60]:
          - generic [ref=e61]: low risk
          - generic [ref=e62]:
            - img [ref=e63]
            - text: 0d streak
      - generic [ref=e65]:
        - generic [ref=e66]:
          - img [ref=e68]
          - paragraph [ref=e71]: Wellness
          - paragraph [ref=e72]: 50/100
        - generic [ref=e73]:
          - img [ref=e75]
          - paragraph [ref=e77]: Chats
          - paragraph [ref=e78]: 0msgs
        - generic [ref=e79]:
          - img [ref=e81]
          - paragraph [ref=e83]: Journals
          - paragraph [ref=e84]: 0entries
        - generic [ref=e85]:
          - img [ref=e87]
          - paragraph [ref=e90]: Mood Logs
          - paragraph [ref=e91]: 0total
      - generic [ref=e92]:
        - generic [ref=e93]:
          - generic [ref=e94]:
            - paragraph [ref=e95]:
              - generic [ref=e96]: Wellness Score
              - generic [ref=e97]: 50/100
            - generic [ref=e100]:
              - generic [ref=e101]: Critical
              - generic [ref=e102]: Moderate
              - generic [ref=e103]: Good
              - generic [ref=e104]: Excellent
          - generic [ref=e105]:
            - generic [ref=e106]:
              - paragraph [ref=e107]: Weekly Mood Trend
              - generic [ref=e108]: Last 7 days
            - application [ref=e112]:
              - generic [ref=e129]:
                - generic [ref=e130]:
                  - generic [ref=e132]: Mon
                  - generic [ref=e134]: Tue
                  - generic [ref=e136]: Wed
                  - generic [ref=e138]: Thu
                  - generic [ref=e140]: Fri
                  - generic [ref=e142]: Sat
                  - generic [ref=e144]: Sun
                - generic [ref=e145]:
                  - generic [ref=e147]: "0"
                  - generic [ref=e149]: "3"
                  - generic [ref=e151]: "6"
                  - generic [ref=e153]: "9"
                  - generic [ref=e155]: "10"
          - generic [ref=e156]:
            - img [ref=e158]
            - paragraph [ref=e166]: No AI insights yet
            - paragraph [ref=e167]: Start a chat to get personalized emotional insights.
            - link "Start chatting" [ref=e168] [cursor=pointer]:
              - /url: /chat
              - text: Start chatting
              - img [ref=e169]
        - generic [ref=e171]:
          - generic [ref=e172]:
            - paragraph [ref=e174]: How are you feeling?
            - generic [ref=e175]:
              - button "😊 Happy" [ref=e176]:
                - generic [ref=e177]: 😊
                - generic [ref=e178]: Happy
              - button "😌 Calm" [ref=e179]:
                - generic [ref=e180]: 😌
                - generic [ref=e181]: Calm
              - button "😐 Neutral" [ref=e182]:
                - generic [ref=e183]: 😐
                - generic [ref=e184]: Neutral
              - button "😔 Sad" [ref=e185]:
                - generic [ref=e186]: 😔
                - generic [ref=e187]: Sad
              - button "😰 Anxious" [ref=e188]:
                - generic [ref=e189]: 😰
                - generic [ref=e190]: Anxious
            - generic [ref=e191]:
              - generic [ref=e192]: Sleep hours
              - spinbutton [ref=e193]: "7"
            - button "Log Mood" [ref=e195]
            - link "🎵 Focus music →" [ref=e196] [cursor=pointer]:
              - /url: https://www.youtube.com/results?search_query=focus+study+lofi+indian
              - text: 🎵
              - generic [ref=e197]: Focus music
              - generic [ref=e198]: →
          - generic [ref=e199]:
            - paragraph [ref=e200]: Quick Access
            - generic [ref=e201]:
              - link "Chat" [ref=e202] [cursor=pointer]:
                - /url: /chat
                - img [ref=e203]
                - generic [ref=e205]: Chat
              - link "Journal" [ref=e206] [cursor=pointer]:
                - /url: /journal
                - img [ref=e207]
                - generic [ref=e209]: Journal
              - link "Assessment" [ref=e210] [cursor=pointer]:
                - /url: /assessment
                - img [ref=e211]
                - generic [ref=e212]: Assessment
              - link "Vent" [ref=e213] [cursor=pointer]:
                - /url: /vent
                - img [ref=e214]
                - generic [ref=e216]: Vent
              - link "Meditate" [ref=e217] [cursor=pointer]:
                - /url: /meditation
                - img [ref=e218]
                - generic [ref=e226]: Meditate
              - link "Groups" [ref=e227] [cursor=pointer]:
                - /url: /groups
                - img [ref=e228]
                - generic [ref=e233]: Groups
              - link "Progress" [ref=e234] [cursor=pointer]:
                - /url: /progress
                - img [ref=e235]
                - generic [ref=e238]: Progress
              - link "Therapist" [ref=e239] [cursor=pointer]:
                - /url: /doctors
                - img [ref=e240]
                - generic [ref=e244]: Therapist
          - generic [ref=e245]:
            - generic [ref=e246]:
              - paragraph [ref=e247]: Assessments
              - button [ref=e248]:
                - img [ref=e249]
            - generic [ref=e251]:
              - generic [ref=e252]:
                - paragraph [ref=e253]: PHQ-9
                - paragraph [ref=e254]: Not taken
              - generic [ref=e255]:
                - paragraph [ref=e256]: GAD-7
                - paragraph [ref=e257]: Not taken
            - link "Take Assessment →" [ref=e258] [cursor=pointer]:
              - /url: /assessment
          - generic [ref=e259]:
            - generic [ref=e260]:
              - paragraph [ref=e261]: Achievements
              - generic [ref=e262]: 1 earned
            - generic "first step" [ref=e264]: 🌱
          - generic [ref=e265]:
            - generic [ref=e266]:
              - img [ref=e267]
              - paragraph [ref=e270]: Daily Reminder
            - paragraph [ref=e271]: Your feelings are valid. Taking 5 minutes to check in with yourself today can make a real difference. 💙
            - link "Talk to AI →" [ref=e272] [cursor=pointer]:
              - /url: /chat
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e278] [cursor=pointer]:
    - img [ref=e279]
  - alert [ref=e282]
  - generic [ref=e283]: "0"
```

# Test source

```ts
  138 |   });
  139 | 
  140 |   test('password show/hide toggle works', async ({ page }) => {
  141 |     await page.goto('/login');
  142 |     const pwField = page.locator('input[type="password"]');
  143 |     await pwField.fill('testpassword');
  144 |     // Find eye icon button near password field
  145 |     const eyeBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
  146 |     if (await eyeBtn.isVisible()) {
  147 |       await eyeBtn.click();
  148 |       // Password field should now be type="text"
  149 |       const textField = page.locator('input[type="text"]').last();
  150 |       await expect(textField).toBeVisible({ timeout: 2000 });
  151 |     }
  152 |   });
  153 | 
  154 |   test('forgot password link navigates correctly', async ({ page }) => {
  155 |     await page.goto('/login');
  156 |     await page.getByRole('link', { name: /forgot/i }).click();
  157 |     await expect(page).toHaveURL(/forgot-password/);
  158 |   });
  159 | });
  160 | 
  161 | test.describe('Logout', () => {
  162 |   let user = testUser();
  163 |   let token = '';
  164 | 
  165 |   test.beforeAll(async () => {
  166 |     const result = await registerViaAPI(user.displayName, user.password);
  167 |     token = result.token;
  168 |   });
  169 | 
  170 |   test.afterAll(async () => {
  171 |     await deleteViaAPI(token);
  172 |   });
  173 | 
  174 |   test('logout clears session and redirects to home', async ({ page }) => {
  175 |     await page.goto('/login');
  176 |     await page.locator('input').first().fill(user.displayName);
  177 |     await page.locator('input[type="password"]').fill(user.password);
  178 |     await page.getByRole('button', { name: /sign in/i }).click();
  179 |     await page.waitForURL(/dashboard|assessment/, { timeout: 15000 });
  180 | 
  181 |     const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  182 |     if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
  183 |       await logoutBtn.click();
  184 |     } else {
  185 |       // Mobile — open menu first
  186 |       const menuBtn = page.locator('header button').last();
  187 |       await menuBtn.click();
  188 |       await page.waitForTimeout(300);
  189 |       await page.getByRole('button', { name: /logout/i }).click();
  190 |     }
  191 | 
  192 |     await page.waitForURL('/', { timeout: 8000 }).catch(() => {});
  193 |     const storedToken = await page.evaluate(() => localStorage.getItem('mindguard_token'));
  194 |     expect(storedToken).toBeFalsy();
  195 |   });
  196 | });
  197 | 
  198 | test.describe('Forgot Password Flow', () => {
  199 |   test('forgot password page loads', async ({ page }) => {
  200 |     await page.goto('/forgot-password');
  201 |     await expect(page.locator('input').first()).toBeVisible({ timeout: 5000 });
  202 |   });
  203 | 
  204 |   test('missing fields show error', async ({ page }) => {
  205 |     await page.goto('/forgot-password');
  206 |     await page.getByRole('button', { name: /send|reset|submit/i }).click();
  207 |     await page.waitForTimeout(1000);
  208 |     const hasError = await page.locator('[class*="error"], [class*="red"], [class*="border-red"]').count() > 0;
  209 |     expect(hasError).toBe(true);
  210 |   });
  211 | });
  212 | 
  213 | test.describe('Security — Frontend Auth', () => {
  214 |   test('XSS in login field is not executed', async ({ page }) => {
  215 |     const alerts: string[] = [];
  216 |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  217 |     await page.goto('/login');
  218 |     await page.locator('input').first().fill('<script>alert("xss")</script>');
  219 |     await page.locator('input[type="password"]').fill('test123');
  220 |     await page.getByRole('button', { name: /sign in/i }).click();
  221 |     await page.waitForTimeout(1000);
  222 |     expect(alerts).toHaveLength(0);
  223 |   });
  224 | 
  225 |   test('auth token not exposed in URL', async ({ page }) => {
  226 |     await page.goto('/login');
  227 |     expect(page.url()).not.toContain('token=');
  228 |     expect(page.url()).not.toContain('jwt=');
  229 |   });
  230 | 
  231 |   test('session expired screen shown for invalid token', async ({ page }) => {
  232 |     await page.addInitScript(() => {
  233 |       localStorage.setItem('mindguard_token', 'invalid.expired.token');
  234 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fake', displayName: 'test' }));
  235 |     });
  236 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  237 |     await page.waitForURL(/login/, { timeout: 10000 }).catch(() => {});
> 238 |     expect(page.url()).toContain('/login');
      |                        ^ Error: expect(received).toContain(expected) // indexOf
  239 |   });
  240 | });
  241 | 
```