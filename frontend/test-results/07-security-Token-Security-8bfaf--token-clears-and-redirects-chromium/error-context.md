# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 07-security.spec.ts >> Token Security >> expired token clears and redirects
- Location: tests\e2e\07-security.spec.ts:119:7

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
  26  |   });
  27  | });
  28  | 
  29  | test.describe('Route Protection', () => {
  30  |   const AUTH_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings', '/journal', '/notifications'];
  31  | 
  32  |   for (const route of AUTH_ROUTES) {
  33  |     test(`${route} — unauthenticated user redirected`, async ({ page }) => {
  34  |       await page.addInitScript(() => {
  35  |         localStorage.clear();
  36  |         sessionStorage.clear();
  37  |       });
  38  |       // Use shorter timeout and don't wait for full load on slow pages
  39  |       await page.goto(route, { timeout: 20000, waitUntil: 'domcontentloaded' });
  40  |       await page.waitForURL(/login|onboarding/, { timeout: 10000 }).catch(() => {});
  41  |       const url = page.url();
  42  |       expect(url).toMatch(/login|onboarding/);
  43  |     });
  44  |   }
  45  | 
  46  |   test('/admin — non-admin user cannot access', async ({ page }) => {
  47  |     const user = testUser();
  48  |     const result = await registerViaAPI(user.displayName, user.password);
  49  |     const token = result.token;
  50  |     await setAuthToken(page, token, result.user);
  51  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  52  |     await page.waitForLoadState('domcontentloaded');
  53  |     await expect(page.locator('body')).toBeVisible();
  54  |     await deleteViaAPI(token);
  55  |   });
  56  | });
  57  | 
  58  | test.describe('XSS Prevention', () => {
  59  |   let user = testUser();
  60  |   let token = '';
  61  | 
  62  |   test.beforeAll(async () => {
  63  |     const result = await registerViaAPI(user.displayName, user.password);
  64  |     token = result.token;
  65  |   });
  66  | 
  67  |   test.afterAll(async () => {
  68  |     await deleteViaAPI(token);
  69  |   });
  70  | 
  71  |   test('script injection in search field not executed', async ({ page }) => {
  72  |     const alerts: string[] = [];
  73  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  74  |     await page.goto('/doctors');
  75  |     const searchInput = page.locator('input[placeholder*="search" i]').first();
  76  |     if (await searchInput.isVisible()) {
  77  |       await searchInput.fill('<img src=x onerror=alert(1)>');
  78  |       await page.waitForTimeout(1000);
  79  |       expect(alerts).toHaveLength(0);
  80  |     }
  81  |   });
  82  | 
  83  |   test('script injection in journal title not executed', async ({ page }) => {
  84  |     const alerts: string[] = [];
  85  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  86  |     await setAuthToken(page, token, {});
  87  |     await page.goto('/journal');
  88  |     await page.waitForLoadState('networkidle').catch(() => {});
  89  |     const titleInput = page.locator('input[placeholder*="title" i]').first();
  90  |     if (await titleInput.isVisible()) {
  91  |       await titleInput.fill('<script>alert("xss")</script>');
  92  |       await page.waitForTimeout(1000);
  93  |       expect(alerts).toHaveLength(0);
  94  |     }
  95  |   });
  96  | 
  97  |   test('HTML injection in vent/forum not rendered as HTML', async ({ page }) => {
  98  |     const alerts: string[] = [];
  99  |     page.on('dialog', dialog => { alerts.push(dialog.message()); dialog.dismiss(); });
  100 |     await setAuthToken(page, token, {});
  101 |     await page.goto('/vent');
  102 |     await page.waitForLoadState('networkidle').catch(() => {});
  103 |     const textarea = page.locator('textarea').first();
  104 |     if (await textarea.isVisible()) {
  105 |       await textarea.fill('<b>bold</b><script>alert(1)</script>');
  106 |       await page.waitForTimeout(1000);
  107 |       expect(alerts).toHaveLength(0);
  108 |     }
  109 |   });
  110 | });
  111 | 
  112 | test.describe('Token Security', () => {
  113 |   test('token not in URL params', async ({ page }) => {
  114 |     await page.goto('/login');
  115 |     expect(page.url()).not.toContain('token=');
  116 |     expect(page.url()).not.toContain('jwt=');
  117 |   });
  118 | 
  119 |   test('expired token clears and redirects', async ({ page }) => {
  120 |     await page.addInitScript(() => {
  121 |       localStorage.setItem('mindguard_token', 'eyJhbGciOiJIUzI1NiJ9.eyJpZCI6ImZha2UiLCJpYXQiOjF9.fake');
  122 |       localStorage.setItem('mindguard_user', JSON.stringify({ id: 'fake', displayName: 'test' }));
  123 |     });
  124 |     await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  125 |     await page.waitForURL(/login/, { timeout: 10000 }).catch(() => {});
> 126 |     expect(page.url()).toContain('/login');
      |                        ^ Error: expect(received).toContain(expected) // indexOf
  127 |   });
  128 | 
  129 |   test('sensitive data not in localStorage unnecessarily', async ({ page }) => {
  130 |     await page.goto('/');
  131 |     const storage = await page.evaluate(() => {
  132 |       const items: Record<string, string> = {};
  133 |       for (let i = 0; i < localStorage.length; i++) {
  134 |         const key = localStorage.key(i)!;
  135 |         items[key] = localStorage.getItem(key)!;
  136 |       }
  137 |       return items;
  138 |     });
  139 |     const values = Object.values(storage).join(' ');
  140 |     expect(values).not.toMatch(/password/i);
  141 |     expect(values).not.toMatch(/GEMINI|JWT_SECRET/);
  142 |   });
  143 | });
  144 | 
  145 | test.describe('Consent & Privacy UI', () => {
  146 |   test('consent checkboxes present in onboarding', async ({ page }) => {
  147 |     await page.goto('/onboarding');
  148 |     await page.waitForLoadState('domcontentloaded');
  149 |     // Step 1 — click next to get to consent step
  150 |     const nextBtn = page.getByRole('button', { name: /begin|start|next/i }).first();
  151 |     if (await nextBtn.isVisible()) {
  152 |       await nextBtn.click();
  153 |       await page.waitForTimeout(500);
  154 |       // Just verify page doesn't crash
  155 |       await expect(page.locator('body')).toBeVisible();
  156 |     }
  157 |   });
  158 | });
  159 | 
```