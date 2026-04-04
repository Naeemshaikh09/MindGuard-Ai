# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-landing.spec.ts >> Landing Page >> dark mode toggle works
- Location: tests\e2e\01-landing.spec.ts:74:7

# Error details

```
Error: expect(locator).toHaveClass(expected) failed

Locator: locator('html')
Expected pattern: /dark/
Received string:  "inter_96ddfbfc-module__RdptXq__variable"
Timeout: 5000ms

Call log:
  - Expect "toHaveClass" with timeout 5000ms
  - waiting for locator('html')
    9 × locator resolved to <html lang="en" data-scroll-behavior="smooth" class="inter_96ddfbfc-module__RdptXq__variable">…</html>
      - unexpected value "inter_96ddfbfc-module__RdptXq__variable"

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e4]:
      - link "MindGuard AI" [ref=e5] [cursor=pointer]:
        - /url: /
        - img [ref=e7]
        - generic [ref=e11]: MindGuard AI
      - navigation [ref=e12]:
        - link "Find Therapist" [ref=e13] [cursor=pointer]:
          - /url: /doctors
        - link "Pricing" [ref=e14] [cursor=pointer]:
          - /url: /pricing
        - link "For Orgs" [ref=e15] [cursor=pointer]:
          - /url: /for-institutions
        - link "For Doctors" [ref=e16] [cursor=pointer]:
          - /url: /for-doctors
        - link "Resources" [ref=e17] [cursor=pointer]:
          - /url: /resources
      - generic [ref=e18]:
        - combobox [ref=e19] [cursor=pointer]:
          - option "EN" [selected]
          - option "हि"
          - option "म"
        - button "Switch to dark mode" [active] [ref=e20]:
          - img [ref=e21]
    - generic [ref=e26]:
      - generic [ref=e27]:
        - generic [ref=e28]:
          - img [ref=e29]
          - text: Privacy-first emotional wellness support
        - generic [ref=e31]:
          - heading "A calm, private, and intelligent space for emotional check-ins." [level=1] [ref=e32]
          - paragraph [ref=e33]: MindGuard AI helps you reflect on your emotional state through gentle assessments and empathetic AI conversations.
        - generic [ref=e34]:
          - link "Start Your Safe Check-In" [ref=e35] [cursor=pointer]:
            - /url: /onboarding
            - button "Start Your Safe Check-In" [ref=e36]:
              - text: Start Your Safe Check-In
              - img
          - link "Sign In to Your Space" [ref=e37] [cursor=pointer]:
            - /url: /login
            - button "Sign In to Your Space" [ref=e38]
        - generic [ref=e39]:
          - generic [ref=e40]:
            - img [ref=e42]
            - heading "Emotion-Aware AI" [level=3] [ref=e45]
            - paragraph [ref=e46]: Sensitive support responses shaped by emotional context.
          - generic [ref=e47]:
            - img [ref=e49]
            - heading "Ethical & Private" [level=3] [ref=e51]
            - paragraph [ref=e52]: Anonymous-first design with clear consent and visibility.
          - generic [ref=e53]:
            - img [ref=e55]
            - heading "Crisis-Aware Support" [level=3] [ref=e57]
            - paragraph [ref=e58]: Guidance and escalation pathways when users need more help.
      - generic [ref=e59]:
        - generic [ref=e61]:
          - generic [ref=e62]:
            - generic [ref=e63]:
              - paragraph [ref=e64]: MindGuard Session
              - heading "How are you feeling today?" [level=3] [ref=e65]
            - generic [ref=e66]: Safe mode active
          - generic [ref=e67]:
            - generic [ref=e68]: I have been feeling overwhelmed lately and I’m not sure how to explain it.
            - generic [ref=e69]: Thank you for sharing that. It sounds like things have been feeling heavy for you. We can take this one step at a time, at your pace.
            - generic [ref=e70]:
              - generic [ref=e71]:
                - paragraph [ref=e72]: Detected emotional tone
                - paragraph [ref=e73]: Anxious • Moderate intensity
              - generic [ref=e74]:
                - paragraph [ref=e75]: Suggested next step
                - paragraph [ref=e76]: Gentle breathing + reflection prompt
        - generic [ref=e77]: Anonymous • Ethical • Supportive
    - generic [ref=e79]:
      - generic [ref=e80]:
        - paragraph [ref=e81]: Why MindGuard
        - heading "Built for India. Built for trust." [level=2] [ref=e82]
        - paragraph [ref=e83]: Mental wellness technology should feel safe before it feels smart.
      - generic [ref=e84]:
        - generic [ref=e85]:
          - img [ref=e87]
          - heading "Anonymous by default" [level=3] [ref=e91]
          - paragraph [ref=e92]: No real name required. Your identity stays private — always.
        - generic [ref=e93]:
          - img [ref=e95]
          - heading "DPDP Act 2023 compliant" [level=3] [ref=e98]
          - paragraph [ref=e99]: Your data rights are protected under India's digital privacy law.
        - generic [ref=e100]:
          - img [ref=e102]
          - heading "8 Indian languages" [level=3] [ref=e107]
          - paragraph [ref=e108]: Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Punjabi & English.
        - generic [ref=e109]:
          - img [ref=e111]
          - heading "AI + Human care" [level=3] [ref=e113]
          - paragraph [ref=e114]: AI for 24/7 support. Verified therapists for when you need more.
    - generic [ref=e116]:
      - generic [ref=e117]:
        - paragraph [ref=e118]: Platform Features
        - heading "Everything you need for mental wellness" [level=2] [ref=e119]
        - paragraph [ref=e120]: From AI chat to verified therapist booking — all in one platform, in your language.
      - generic [ref=e121]:
        - generic [ref=e122]:
          - generic [ref=e123]: "01"
          - heading "Gentle Self-Assessment" [level=3] [ref=e124]
          - paragraph [ref=e125]: PHQ-9 and GAD-7 screening in a calm, non-intrusive flow. Understand your mental health in minutes.
        - generic [ref=e126]:
          - generic [ref=e127]: "02"
          - heading "AI Emotional Support" [level=3] [ref=e128]
          - paragraph [ref=e129]: Chat in Hindi, Marathi, Hinglish, Tamil, Telugu, Bengali or English. The AI responds in your language.
        - generic [ref=e130]:
          - generic [ref=e131]: "03"
          - heading "Voice Assistant" [level=3] [ref=e132]
          - paragraph [ref=e133]: Speak freely — the AI listens, understands, and responds with an Indian-accented voice in your language.
        - generic [ref=e134]:
          - generic [ref=e135]: "04"
          - heading "Vent Space" [level=3] [ref=e136]
          - paragraph [ref=e137]: Just say it. No advice, no judgment. The AI only listens and validates — a pure safe space to express.
        - generic [ref=e138]:
          - generic [ref=e139]: "05"
          - heading "Student Mode" [level=3] [ref=e140]
          - paragraph [ref=e141]: Built for JEE/NEET/board exam stress, parent pressure, and academic burnout. Specific coping tools.
        - generic [ref=e142]:
          - generic [ref=e143]: "06"
          - heading "Guided Meditation" [level=3] [ref=e144]
          - paragraph [ref=e145]: Pranayama, Anulom Vilom, Yoga Nidra, Om Chanting — Indian techniques with Hindi/English guidance.
        - generic [ref=e146]:
          - generic [ref=e147]: "07"
          - heading "Peer Support Groups" [level=3] [ref=e148]
          - paragraph [ref=e149]: Anonymous real-time group chat rooms by topic — exam stress, anxiety, loneliness, relationships.
        - generic [ref=e150]:
          - generic [ref=e151]: "08"
          - heading "Risk Detection & Safety" [level=3] [ref=e152]
          - paragraph [ref=e153]: Crisis-aware AI that detects distress in 8 Indian languages and surfaces helplines immediately.
      - link "Get started for free" [ref=e155] [cursor=pointer]:
        - /url: /onboarding
        - text: Get started for free
        - img [ref=e156]
    - generic [ref=e159]:
      - generic [ref=e160]:
        - paragraph [ref=e161]: How It Works
        - heading "From screening to support in minutes" [level=2] [ref=e162]
      - generic [ref=e163]:
        - generic [ref=e166]:
          - generic [ref=e167]: "01"
          - heading "Take the AI screening" [level=3] [ref=e168]
          - paragraph [ref=e169]: PHQ-9, GAD-7, stress & sleep assessment in your language. Takes 5 minutes.
        - generic [ref=e172]:
          - generic [ref=e173]: "02"
          - heading "Get matched" [level=3] [ref=e174]
          - paragraph [ref=e175]: AI analyzes your results and suggests the right type of support — AI chat or verified therapist.
        - generic [ref=e178]:
          - generic [ref=e179]: "03"
          - heading "Start your journey" [level=3] [ref=e180]
          - paragraph [ref=e181]: Chat with AI 24/7, book a therapist session, or join peer support groups.
        - generic [ref=e183]:
          - generic [ref=e184]: "04"
          - heading "Track your progress" [level=3] [ref=e185]
          - paragraph [ref=e186]: See your mood trends, assessment history, and session reports over time.
      - paragraph [ref=e188]: "Important: MindGuard AI supports reflection and early guidance. It does not replace licensed professionals. In emergencies, please contact iCall: 9152987821 or Emergency: 112."
    - generic [ref=e190]:
      - generic [ref=e191]:
        - paragraph [ref=e192]: Pricing
        - heading "Affordable mental wellness for India" [level=2] [ref=e193]
        - paragraph [ref=e194]: Start free. Upgrade when you need more.
      - generic [ref=e195]:
        - generic [ref=e196]:
          - paragraph [ref=e197]: Free
          - generic [ref=e198]:
            - generic [ref=e199]: ₹0
            - generic [ref=e200]: /forever
          - paragraph [ref=e201]: Start your wellness journey
          - list [ref=e202]:
            - listitem [ref=e203]: AI chat support
            - listitem [ref=e205]: PHQ-9 & GAD-7 screening
            - listitem [ref=e207]: Mood tracking
            - listitem [ref=e209]: Crisis resources
            - listitem [ref=e211]: 8 Indian languages
          - link "Get Started Free" [ref=e213] [cursor=pointer]:
            - /url: /onboarding
            - button "Get Started Free" [ref=e214]
        - generic [ref=e215]:
          - generic [ref=e216]: Most Popular
          - paragraph [ref=e217]: Plus
          - generic [ref=e218]:
            - generic [ref=e219]: ₹149
            - generic [ref=e220]: /per month
          - paragraph [ref=e221]: For deeper support
          - list [ref=e222]:
            - listitem [ref=e223]: Everything in Free
            - listitem [ref=e225]: Unlimited AI sessions
            - listitem [ref=e227]: Full session reports
            - listitem [ref=e229]: Voice assistant
            - listitem [ref=e231]: Guided meditation
            - listitem [ref=e233]: Priority support
          - link "Start Plus" [ref=e235] [cursor=pointer]:
            - /url: /onboarding
            - button "Start Plus" [ref=e236]
        - generic [ref=e237]:
          - paragraph [ref=e238]: Care
          - generic [ref=e239]:
            - generic [ref=e240]: ₹499
            - generic [ref=e241]: /per month
          - paragraph [ref=e242]: AI + Human therapy
          - list [ref=e243]:
            - listitem [ref=e244]: Everything in Plus
            - listitem [ref=e246]: Discounted therapist sessions
            - listitem [ref=e248]: Priority booking
            - listitem [ref=e250]: Session summaries
            - listitem [ref=e252]: Progress tracking
            - listitem [ref=e254]: WhatsApp reports
          - link "Start Care" [ref=e256] [cursor=pointer]:
            - /url: /onboarding
            - button "Start Care" [ref=e257]
    - generic [ref=e260]:
      - heading "Your mental health matters." [level=2] [ref=e261]
      - paragraph [ref=e262]: Join thousands of Indians who are taking care of their mental wellness with MindGuard AI.
      - generic [ref=e263]:
        - link "Start Free Today" [ref=e264] [cursor=pointer]:
          - /url: /onboarding
          - button "Start Free Today" [ref=e265]:
            - text: Start Free Today
            - img
        - link "Find a Therapist" [ref=e266] [cursor=pointer]:
          - /url: /therapist
          - button "Find a Therapist" [ref=e267]:
            - img
            - text: Find a Therapist
    - generic [ref=e270]:
      - generic [ref=e271]:
        - generic [ref=e273]: M
        - generic [ref=e274]: MindGuard AI
      - generic [ref=e275]:
        - link "Therapist" [ref=e276] [cursor=pointer]:
          - /url: /therapist
        - link "Pricing" [ref=e277] [cursor=pointer]:
          - /url: /pricing
        - link "For Institutions" [ref=e278] [cursor=pointer]:
          - /url: /for-institutions
        - link "For Doctors" [ref=e279] [cursor=pointer]:
          - /url: /for-doctors
        - link "Resources" [ref=e280] [cursor=pointer]:
          - /url: /resources
        - link "Privacy" [ref=e281] [cursor=pointer]:
          - /url: /settings
        - link "Admin" [ref=e282] [cursor=pointer]:
          - /url: /admin
      - paragraph [ref=e283]: © 2026 MindGuard AI. DPDP Act 2023 Compliant.
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e289] [cursor=pointer]:
    - img [ref=e290]
```

# Test source

```ts
  1   | /**
  2   |  * E2E — Landing Page & Public Routes
  3   |  * Phase 3 UI/UX: page readability, calm interface, CTAs visible, mobile responsiveness
  4   |  */
  5   | 
  6   | import { test, expect } from '@playwright/test';
  7   | 
  8   | test.describe('Landing Page', () => {
  9   |   test.beforeEach(async ({ page }) => {
  10  |     await page.goto('/');
  11  |   });
  12  | 
  13  |   test('loads without errors', async ({ page }) => {
  14  |     await expect(page).toHaveTitle(/MindGuard/i);
  15  |     // No console errors
  16  |     const errors: string[] = [];
  17  |     page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  18  |     await page.waitForLoadState('networkidle').catch(() => {});
  19  |     expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  20  |   });
  21  | 
  22  |   test('hero section visible with CTA buttons', async ({ page }) => {
  23  |     // Headline visible
  24  |     await expect(page.locator('h1').first()).toBeVisible();
  25  |     // Primary CTA
  26  |     const startBtn = page.getByRole('link', { name: /start free|get started|begin/i }).first();
  27  |     await expect(startBtn).toBeVisible();
  28  |     // Secondary CTA
  29  |     const screeningBtn = page.getByRole('link', { name: /screening|assessment/i }).first();
  30  |     await expect(screeningBtn).toBeVisible();
  31  |   });
  32  | 
  33  |   test('stats row visible (10,000+ users, 8 languages, etc)', async ({ page }) => {
  34  |     await expect(page.getByText(/10,000/)).toBeVisible();
  35  |     await expect(page.getByText(/8/)).toBeVisible();
  36  |     await expect(page.getByText(/anonymous/i)).toBeVisible();
  37  |   });
  38  | 
  39  |   test('pricing section visible', async ({ page }) => {
  40  |     await page.locator('#pricing').scrollIntoViewIfNeeded().catch(() => {});
  41  |     await expect(page.getByText(/free/i).first()).toBeVisible();
  42  |     await expect(page.getByText(/₹149/)).toBeVisible();
  43  |     await expect(page.getByText(/₹499/)).toBeVisible();
  44  |   });
  45  | 
  46  |   test('footer has important links', async ({ page }) => {
  47  |     await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  48  |     await expect(page.getByRole('link', { name: /therapist/i }).last()).toBeVisible();
  49  |     await expect(page.getByRole('link', { name: /pricing/i }).last()).toBeVisible();
  50  |   });
  51  | 
  52  |   test('no horizontal scroll on mobile', async ({ page }) => {
  53  |     const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  54  |     const viewportWidth = page.viewportSize()?.width || 375;
  55  |     expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 5); // 5px tolerance
  56  |   });
  57  | 
  58  |   test('important CTAs visible above the fold', async ({ page }) => {
  59  |     const viewportHeight = page.viewportSize()?.height || 800;
  60  |     const ctaBox = await page.getByRole('link', { name: /start free|get started/i }).first().boundingBox();
  61  |     if (ctaBox) {
  62  |       expect(ctaBox.y).toBeLessThan(viewportHeight);
  63  |     }
  64  |   });
  65  | 
  66  |   test('navbar is visible and sticky', async ({ page }) => {
  67  |     const navbar = page.locator('header').first();
  68  |     await expect(navbar).toBeVisible();
  69  |     // Scroll down and check navbar still visible
  70  |     await page.evaluate(() => window.scrollTo(0, 500));
  71  |     await expect(navbar).toBeVisible();
  72  |   });
  73  | 
  74  |   test('dark mode toggle works', async ({ page }) => {
  75  |     const toggle = page.locator('button[aria-label*="mode"], button[title*="mode"]').first();
  76  |     if (await toggle.isVisible()) {
  77  |       await toggle.click();
  78  |       // Check dark class applied
  79  |       const html = page.locator('html');
> 80  |       await expect(html).toHaveClass(/dark/);
      |                          ^ Error: expect(locator).toHaveClass(expected) failed
  81  |     }
  82  |   });
  83  | });
  84  | 
  85  | test.describe('Public Routes Accessible', () => {
  86  |   const PUBLIC_ROUTES = [
  87  |     { path: '/login', title: /sign in|login|welcome back/i },
  88  |     { path: '/onboarding', title: /welcome|onboarding|mindguard/i },
  89  |     { path: '/doctors', title: /therapist|doctor|professional/i },
  90  |     { path: '/pricing', title: /pricing|plan/i },
  91  |     { path: '/for-doctors', title: /doctor|therapist/i },
  92  |     { path: '/for-institutions', title: /institution|organization/i },
  93  |   ];
  94  | 
  95  |   for (const route of PUBLIC_ROUTES) {
  96  |     test(`${route.path} loads correctly`, async ({ page }) => {
  97  |       await page.goto(route.path);
  98  |       await page.waitForLoadState('domcontentloaded');
  99  |       // Should not redirect to login
  100 |       expect(page.url()).toContain(route.path);
  101 |       // Should have some content
  102 |       await expect(page.locator('main, [role="main"], body').first()).toBeVisible();
  103 |     });
  104 |   }
  105 | });
  106 | 
  107 | test.describe('Protected Routes Redirect', () => {
  108 |   const PROTECTED_ROUTES = ['/dashboard', '/chat', '/assessment', '/bookings', '/progress', '/settings'];
  109 | 
  110 |   for (const route of PROTECTED_ROUTES) {
  111 |     test(`${route} redirects to login when not authenticated`, async ({ page }) => {
  112 |       await page.goto(route);
  113 |       await page.waitForURL(/login|onboarding/, { timeout: 8000 }).catch(() => {});
  114 |       // Should be on login or onboarding page
  115 |       const url = page.url();
  116 |       const isRedirected = url.includes('/login') || url.includes('/onboarding');
  117 |       expect(isRedirected).toBe(true);
  118 |     });
  119 |   }
  120 | });
  121 | 
```