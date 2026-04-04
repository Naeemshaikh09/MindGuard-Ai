# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-landing.spec.ts >> Landing Page >> hero section visible with CTA buttons
- Location: tests\e2e\01-landing.spec.ts:22:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('link', { name: /screening|assessment/i }).first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByRole('link', { name: /screening|assessment/i }).first()

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e4]:
      - generic [ref=e5]:
        - img [ref=e7]
        - heading "Choose your language" [level=2] [ref=e11]
        - paragraph [ref=e12]: Select your preferred language to begin your safe space journey.
      - generic [ref=e13]:
        - button "English Primary support language" [ref=e14]:
          - generic [ref=e15]:
            - paragraph [ref=e16]: English
            - paragraph [ref=e17]: Primary support language
        - button "हिंदी (Hindi) प्राथमिक सहायता भाषा" [ref=e19]:
          - generic [ref=e20]:
            - paragraph [ref=e21]: हिंदी (Hindi)
            - paragraph [ref=e22]: प्राथमिक सहायता भाषा
        - button "मराठी (Marathi) प्राथमिक आधार भाषा" [ref=e24]:
          - generic [ref=e25]:
            - paragraph [ref=e26]: मराठी (Marathi)
            - paragraph [ref=e27]: प्राथमिक आधार भाषा
      - button "Skip for now" [ref=e29]
    - generic [ref=e31]:
      - link "MindGuard AI" [ref=e32] [cursor=pointer]:
        - /url: /
        - img [ref=e34]
        - generic [ref=e38]: MindGuard AI
      - navigation [ref=e39]:
        - link "Find Therapist" [ref=e40] [cursor=pointer]:
          - /url: /doctors
        - link "Pricing" [ref=e41] [cursor=pointer]:
          - /url: /pricing
        - link "For Orgs" [ref=e42] [cursor=pointer]:
          - /url: /for-institutions
        - link "For Doctors" [ref=e43] [cursor=pointer]:
          - /url: /for-doctors
        - link "Resources" [ref=e44] [cursor=pointer]:
          - /url: /resources
      - generic [ref=e45]:
        - combobox [ref=e46] [cursor=pointer]:
          - option "EN" [selected]
          - option "हि"
          - option "म"
        - button "Switch to dark mode" [ref=e47]:
          - img [ref=e48]
        - generic [ref=e50]:
          - link "Doctor Login" [ref=e51] [cursor=pointer]:
            - /url: /doctor-login
            - button "Doctor Login" [ref=e52]
          - link "Sign In" [ref=e53] [cursor=pointer]:
            - /url: /login
            - button "Sign In" [ref=e54]
          - link "Get Started" [ref=e55] [cursor=pointer]:
            - /url: /onboarding
            - button "Get Started" [ref=e56]
    - generic [ref=e59]:
      - generic [ref=e60]:
        - generic [ref=e61]:
          - img [ref=e62]
          - text: Privacy-first emotional wellness support
        - generic [ref=e64]:
          - heading "A calm, private, and intelligent space for emotional check-ins." [level=1] [ref=e65]
          - paragraph [ref=e66]: MindGuard AI helps you reflect on your emotional state through gentle assessments and empathetic AI conversations.
        - generic [ref=e67]:
          - link "Start Your Safe Check-In" [ref=e68] [cursor=pointer]:
            - /url: /onboarding
            - button "Start Your Safe Check-In" [ref=e69]:
              - text: Start Your Safe Check-In
              - img
          - link "Sign In to Your Space" [ref=e70] [cursor=pointer]:
            - /url: /login
            - button "Sign In to Your Space" [ref=e71]
        - generic [ref=e72]:
          - generic [ref=e73]:
            - img [ref=e75]
            - heading "Emotion-Aware AI" [level=3] [ref=e78]
            - paragraph [ref=e79]: Sensitive support responses shaped by emotional context.
          - generic [ref=e80]:
            - img [ref=e82]
            - heading "Ethical & Private" [level=3] [ref=e84]
            - paragraph [ref=e85]: Anonymous-first design with clear consent and visibility.
          - generic [ref=e86]:
            - img [ref=e88]
            - heading "Crisis-Aware Support" [level=3] [ref=e90]
            - paragraph [ref=e91]: Guidance and escalation pathways when users need more help.
      - generic [ref=e92]:
        - generic [ref=e94]:
          - generic [ref=e95]:
            - generic [ref=e96]:
              - paragraph [ref=e97]: MindGuard Session
              - heading "How are you feeling today?" [level=3] [ref=e98]
            - generic [ref=e99]: Safe mode active
          - generic [ref=e100]:
            - generic [ref=e101]: I have been feeling overwhelmed lately and I’m not sure how to explain it.
            - generic [ref=e102]: Thank you for sharing that. It sounds like things have been feeling heavy for you. We can take this one step at a time, at your pace.
            - generic [ref=e103]:
              - generic [ref=e104]:
                - paragraph [ref=e105]: Detected emotional tone
                - paragraph [ref=e106]: Anxious • Moderate intensity
              - generic [ref=e107]:
                - paragraph [ref=e108]: Suggested next step
                - paragraph [ref=e109]: Gentle breathing + reflection prompt
        - generic [ref=e110]: Anonymous • Ethical • Supportive
    - generic [ref=e112]:
      - generic [ref=e113]:
        - paragraph [ref=e114]: Why MindGuard
        - heading "Built for India. Built for trust." [level=2] [ref=e115]
        - paragraph [ref=e116]: Mental wellness technology should feel safe before it feels smart.
      - generic [ref=e117]:
        - generic [ref=e118]:
          - img [ref=e120]
          - heading "Anonymous by default" [level=3] [ref=e124]
          - paragraph [ref=e125]: No real name required. Your identity stays private — always.
        - generic [ref=e126]:
          - img [ref=e128]
          - heading "DPDP Act 2023 compliant" [level=3] [ref=e131]
          - paragraph [ref=e132]: Your data rights are protected under India's digital privacy law.
        - generic [ref=e133]:
          - img [ref=e135]
          - heading "8 Indian languages" [level=3] [ref=e140]
          - paragraph [ref=e141]: Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Punjabi & English.
        - generic [ref=e142]:
          - img [ref=e144]
          - heading "AI + Human care" [level=3] [ref=e146]
          - paragraph [ref=e147]: AI for 24/7 support. Verified therapists for when you need more.
    - generic [ref=e149]:
      - generic [ref=e150]:
        - paragraph [ref=e151]: Platform Features
        - heading "Everything you need for mental wellness" [level=2] [ref=e152]
        - paragraph [ref=e153]: From AI chat to verified therapist booking — all in one platform, in your language.
      - generic [ref=e154]:
        - generic [ref=e155]:
          - generic [ref=e156]: "01"
          - heading "Gentle Self-Assessment" [level=3] [ref=e157]
          - paragraph [ref=e158]: PHQ-9 and GAD-7 screening in a calm, non-intrusive flow. Understand your mental health in minutes.
        - generic [ref=e159]:
          - generic [ref=e160]: "02"
          - heading "AI Emotional Support" [level=3] [ref=e161]
          - paragraph [ref=e162]: Chat in Hindi, Marathi, Hinglish, Tamil, Telugu, Bengali or English. The AI responds in your language.
        - generic [ref=e163]:
          - generic [ref=e164]: "03"
          - heading "Voice Assistant" [level=3] [ref=e165]
          - paragraph [ref=e166]: Speak freely — the AI listens, understands, and responds with an Indian-accented voice in your language.
        - generic [ref=e167]:
          - generic [ref=e168]: "04"
          - heading "Vent Space" [level=3] [ref=e169]
          - paragraph [ref=e170]: Just say it. No advice, no judgment. The AI only listens and validates — a pure safe space to express.
        - generic [ref=e171]:
          - generic [ref=e172]: "05"
          - heading "Student Mode" [level=3] [ref=e173]
          - paragraph [ref=e174]: Built for JEE/NEET/board exam stress, parent pressure, and academic burnout. Specific coping tools.
        - generic [ref=e175]:
          - generic [ref=e176]: "06"
          - heading "Guided Meditation" [level=3] [ref=e177]
          - paragraph [ref=e178]: Pranayama, Anulom Vilom, Yoga Nidra, Om Chanting — Indian techniques with Hindi/English guidance.
        - generic [ref=e179]:
          - generic [ref=e180]: "07"
          - heading "Peer Support Groups" [level=3] [ref=e181]
          - paragraph [ref=e182]: Anonymous real-time group chat rooms by topic — exam stress, anxiety, loneliness, relationships.
        - generic [ref=e183]:
          - generic [ref=e184]: "08"
          - heading "Risk Detection & Safety" [level=3] [ref=e185]
          - paragraph [ref=e186]: Crisis-aware AI that detects distress in 8 Indian languages and surfaces helplines immediately.
      - link "Get started for free" [ref=e188] [cursor=pointer]:
        - /url: /onboarding
        - text: Get started for free
        - img [ref=e189]
    - generic [ref=e192]:
      - generic [ref=e193]:
        - paragraph [ref=e194]: How It Works
        - heading "From screening to support in minutes" [level=2] [ref=e195]
      - generic [ref=e196]:
        - generic [ref=e199]:
          - generic [ref=e200]: "01"
          - heading "Take the AI screening" [level=3] [ref=e201]
          - paragraph [ref=e202]: PHQ-9, GAD-7, stress & sleep assessment in your language. Takes 5 minutes.
        - generic [ref=e205]:
          - generic [ref=e206]: "02"
          - heading "Get matched" [level=3] [ref=e207]
          - paragraph [ref=e208]: AI analyzes your results and suggests the right type of support — AI chat or verified therapist.
        - generic [ref=e211]:
          - generic [ref=e212]: "03"
          - heading "Start your journey" [level=3] [ref=e213]
          - paragraph [ref=e214]: Chat with AI 24/7, book a therapist session, or join peer support groups.
        - generic [ref=e216]:
          - generic [ref=e217]: "04"
          - heading "Track your progress" [level=3] [ref=e218]
          - paragraph [ref=e219]: See your mood trends, assessment history, and session reports over time.
      - paragraph [ref=e221]: "Important: MindGuard AI supports reflection and early guidance. It does not replace licensed professionals. In emergencies, please contact iCall: 9152987821 or Emergency: 112."
    - generic [ref=e223]:
      - generic [ref=e224]:
        - paragraph [ref=e225]: Pricing
        - heading "Affordable mental wellness for India" [level=2] [ref=e226]
        - paragraph [ref=e227]: Start free. Upgrade when you need more.
      - generic [ref=e228]:
        - generic [ref=e229]:
          - paragraph [ref=e230]: Free
          - generic [ref=e231]:
            - generic [ref=e232]: ₹0
            - generic [ref=e233]: /forever
          - paragraph [ref=e234]: Start your wellness journey
          - list [ref=e235]:
            - listitem [ref=e236]: AI chat support
            - listitem [ref=e238]: PHQ-9 & GAD-7 screening
            - listitem [ref=e240]: Mood tracking
            - listitem [ref=e242]: Crisis resources
            - listitem [ref=e244]: 8 Indian languages
          - link "Get Started Free" [ref=e246] [cursor=pointer]:
            - /url: /onboarding
            - button "Get Started Free" [ref=e247]
        - generic [ref=e248]:
          - generic [ref=e249]: Most Popular
          - paragraph [ref=e250]: Plus
          - generic [ref=e251]:
            - generic [ref=e252]: ₹149
            - generic [ref=e253]: /per month
          - paragraph [ref=e254]: For deeper support
          - list [ref=e255]:
            - listitem [ref=e256]: Everything in Free
            - listitem [ref=e258]: Unlimited AI sessions
            - listitem [ref=e260]: Full session reports
            - listitem [ref=e262]: Voice assistant
            - listitem [ref=e264]: Guided meditation
            - listitem [ref=e266]: Priority support
          - link "Start Plus" [ref=e268] [cursor=pointer]:
            - /url: /onboarding
            - button "Start Plus" [ref=e269]
        - generic [ref=e270]:
          - paragraph [ref=e271]: Care
          - generic [ref=e272]:
            - generic [ref=e273]: ₹499
            - generic [ref=e274]: /per month
          - paragraph [ref=e275]: AI + Human therapy
          - list [ref=e276]:
            - listitem [ref=e277]: Everything in Plus
            - listitem [ref=e279]: Discounted therapist sessions
            - listitem [ref=e281]: Priority booking
            - listitem [ref=e283]: Session summaries
            - listitem [ref=e285]: Progress tracking
            - listitem [ref=e287]: WhatsApp reports
          - link "Start Care" [ref=e289] [cursor=pointer]:
            - /url: /onboarding
            - button "Start Care" [ref=e290]
    - generic [ref=e293]:
      - heading "Your mental health matters." [level=2] [ref=e294]
      - paragraph [ref=e295]: Join thousands of Indians who are taking care of their mental wellness with MindGuard AI.
      - generic [ref=e296]:
        - link "Start Free Today" [ref=e297] [cursor=pointer]:
          - /url: /onboarding
          - button "Start Free Today" [ref=e298]:
            - text: Start Free Today
            - img
        - link "Find a Therapist" [ref=e299] [cursor=pointer]:
          - /url: /therapist
          - button "Find a Therapist" [ref=e300]:
            - img
            - text: Find a Therapist
    - generic [ref=e303]:
      - generic [ref=e304]:
        - generic [ref=e306]: M
        - generic [ref=e307]: MindGuard AI
      - generic [ref=e308]:
        - link "Therapist" [ref=e309] [cursor=pointer]:
          - /url: /therapist
        - link "Pricing" [ref=e310] [cursor=pointer]:
          - /url: /pricing
        - link "For Institutions" [ref=e311] [cursor=pointer]:
          - /url: /for-institutions
        - link "For Doctors" [ref=e312] [cursor=pointer]:
          - /url: /for-doctors
        - link "Resources" [ref=e313] [cursor=pointer]:
          - /url: /resources
        - link "Privacy" [ref=e314] [cursor=pointer]:
          - /url: /settings
        - link "Admin" [ref=e315] [cursor=pointer]:
          - /url: /admin
      - paragraph [ref=e316]: © 2026 MindGuard AI. DPDP Act 2023 Compliant.
  - region "Notifications alt+T"
  - button "Open Next.js Dev Tools" [ref=e322] [cursor=pointer]:
    - img [ref=e323]
  - alert [ref=e326]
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
> 30  |     await expect(screeningBtn).toBeVisible();
      |                                ^ Error: expect(locator).toBeVisible() failed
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
  80  |       await expect(html).toHaveClass(/dark/);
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