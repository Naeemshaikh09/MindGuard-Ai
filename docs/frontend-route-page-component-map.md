# MindGuard AI — Frontend Route, Page, Layout & Component Map

> Scope: Frontend architecture planning only. No code. No backend changes. No API redesign.
> Based on existing frontend structure + all completed specs and blueprints.

---

## CHUNK 1 — Route Groups

MindGuard uses Next.js App Router. Routes are organized into logical groups by audience and access level.

### Route Group Structure

```
app/
├── (public)/           → Marketing, landing, pricing, for-doctors, for-institutions
├── (auth)/             → Login, signup, doctor-login, forgot-password
├── (onboarding)/       → Onboarding flow (multi-step)
├── (user)/             → All authenticated user app pages
├── (doctor)/           → Doctor-facing pages (dashboard, profile, patients)
├── (admin)/            → Admin + developer console pages
```

### Group Definitions

(public)
- No auth required
- Uses PublicLayout (Navbar + Footer)
- SEO-optimized, static or ISR rendering preferred
- Pages: /, /pricing, /for-doctors, /for-institutions, /student, /therapist, /meditation, /resources

(auth)
- No auth required, redirect if already logged in
- Uses AuthLayout (centered card, no sidebar)
- Pages: /login, /signup, /doctor-login, /doctors/register, /forgot-password

(onboarding)
- Requires auth token but no completed profile
- Uses OnboardingLayout (progress bar, no sidebar, no nav)
- Pages: /onboarding (multi-step wizard)

(user)
- Requires valid user session
- Uses UserAppLayout (Navbar + Sidebar + BottomNav on mobile)
- Pages: /dashboard, /chat, /assessment, /assessment/results, /journal, /mood, /doctors, /doctors/[id], /doctors/[id]/book, /bookings, /bookings/[id], /bookings/[id]/messages, /bookings/[id]/intake, /bookings/[id]/summary, /bookings/[id]/invoice, /session/[roomId], /progress, /report, /care-path, /programs, /programs/[id], /forum, /groups, /vent, /notifications, /settings, /profile, /upgrade, /search

(doctor)
- Requires valid doctor session
- Uses DoctorLayout (DoctorNavbar + DoctorSidebar)
- Pages: /doctor-dashboard, /doctor-profile, /doctor-pricing

(admin)
- Requires admin or developer role
- Uses AdminLayout (AdminSidebar + AdminTopbar)
- Pages: /admin, /developer

---

## CHUNK 2 — Full Page Inventory

### Public Pages

| Route | Page Name | Purpose |
|---|---|---|
| / | Landing | Hero, features, testimonials, CTA |
| /pricing | Pricing | Plan comparison, upgrade CTA |
| /for-doctors | For Doctors | Doctor recruitment landing |
| /for-institutions | For Institutions | B2B/enterprise landing |
| /student | Student Hub | Student-specific mental health landing |
| /therapist | Therapist Info | Info page for therapists |
| /meditation | Meditation Resources | Guided meditation content |
| /resources | Resources | Articles, guides, self-help |
| /offline | Offline Fallback | PWA offline page |
| /not-found | 404 | Global not found |

### Auth Pages

| Route | Page Name | Purpose |
|---|---|---|
| /login | User Login | Email/password + social login |
| /signup | User Signup | Registration + email verify |
| /doctor-login | Doctor Login | Separate doctor auth entry |
| /doctors/register | Doctor Registration | Doctor onboarding signup |
| /forgot-password | Forgot Password | Password reset flow |

### Onboarding Pages

| Route | Page Name | Purpose |
|---|---|---|
| /onboarding | Onboarding Wizard | Multi-step: goals, concerns, preferences, consent |

### User App Pages

| Route | Page Name | Purpose |
|---|---|---|
| /dashboard | Dashboard | Wellness score, mood, AI insights, quick actions |
| /chat | AI Chat | Conversational AI therapy assistant |
| /vent | Vent Space | Anonymous free-form emotional expression |
| /assessment | Assessment | PHQ-9, GAD-7, and custom assessments |
| /assessment/results | Assessment Results | Scored results + recommendations |
| /journal | Journal | Private journal entries with mood tagging |
| /mood | Mood Log | Daily mood check-in (can be modal or page) |
| /doctors | Doctor Listing | Browse/filter/search therapists |
| /doctors/[id] | Doctor Profile | Full profile, reviews, availability |
| /doctors/[id]/book | Booking Flow | Select slot, confirm, pay |
| /bookings | My Bookings | List of all user bookings |
| /bookings/[id] | Booking Detail | Single booking view |
| /bookings/[id]/messages | Booking Messages | Pre/post session messaging |
| /bookings/[id]/intake | Intake Form | Pre-session intake questionnaire |
| /bookings/[id]/summary | Session Summary | Post-session notes and summary |
| /bookings/[id]/invoice | Invoice | Payment receipt/invoice |
| /session/[roomId] | Live Session | Video/audio session room (Daily.co) |
| /progress | Progress | Mood trends, assessment history, streaks |
| /report | Reports | Downloadable PDF reports |
| /care-path | Care Path | AI-recommended care journey |
| /programs | Programs | Recovery/wellness programs list |
| /programs/[id] | Program Detail | Single program view + enroll |
| /forum | Community Forum | Public posts, replies, reactions |
| /groups | Support Groups | Group sessions and communities |
| /notifications | Notifications | All user notifications |
| /settings | Settings | Account, privacy, 2FA, consent, notifications |
| /profile | Profile | User profile view/edit |
| /upgrade | Upgrade | Subscription upgrade flow |
| /search | Search | Global search across doctors, content, forum |

### Doctor Pages

| Route | Page Name | Purpose |
|---|---|---|
| /doctor-dashboard | Doctor Dashboard | Appointments, patients, earnings, messages |
| /doctor-profile | Doctor Profile Edit | Edit public profile, availability, rates |
| /doctor-pricing | Doctor Pricing | Manage session pricing and packages |

### Admin / Developer Pages

| Route | Page Name | Purpose |
|---|---|---|
| /admin | Admin Console | Users, doctors, flags, analytics, moderation |
| /developer | Developer Console | API keys, logs, system health, feature flags |

---

## CHUNK 3 — Layout Strategy

### Layout Definitions

PublicLayout
- Used by: (public) route group
- Contains: Navbar (marketing), Footer
- Behavior: No auth check, SEO meta tags, open graph support
- Mobile: Hamburger menu, sticky top nav

AuthLayout
- Used by: /login, /signup, /doctor-login, /doctors/register, /forgot-password
- Contains: Centered card container, MindGuard logo, no sidebar
- Behavior: Redirect to /dashboard if already authenticated (user) or /doctor-dashboard (doctor)
- Mobile: Full-screen card, no distractions

OnboardingLayout
- Used by: /onboarding
- Contains: Progress bar (step indicator), logo, no sidebar, no footer
- Behavior: Blocks back navigation mid-flow, saves progress to session
- Mobile: Full-screen step-by-step, large tap targets

UserAppLayout
- Used by: All (user) pages
- Contains: Navbar (top), Sidebar (desktop), BottomNav (mobile), PageContainer
- Behavior: AuthGuard wraps all children, redirects to /login if unauthenticated
- Mobile: Sidebar hidden, BottomNav shown, collapsible top bar

DoctorLayout
- Used by: /doctor-dashboard, /doctor-profile, /doctor-pricing
- Contains: DoctorNavbar, DoctorSidebar (desktop), DoctorBottomNav (mobile)
- Behavior: DoctorAuthGuard, redirects to /doctor-login if unauthenticated
- Mobile: Sidebar collapses to bottom nav

AdminLayout
- Used by: /admin, /developer
- Contains: AdminSidebar (always visible), AdminTopbar, no BottomNav
- Behavior: AdminAuthGuard, role check (admin or developer), redirect to /login if unauthorized
- Mobile: Sidebar collapses to drawer

ProtectedLayout (shared wrapper)
- Wraps UserAppLayout, DoctorLayout, AdminLayout
- Handles: token refresh, session expiry modal, global error boundary
- Injects: user context, notification badge, theme

---

## CHUNK 4 — Shared Component Architecture

### Layout Components

| Component | Location | Used In |
|---|---|---|
| Navbar | components/layout/Navbar.tsx | PublicLayout, UserAppLayout |
| BottomNav | components/layout/BottomNav.tsx | UserAppLayout (mobile) |
| PageContainer | components/layout/PageContainer.tsx | All app pages |
| DoctorSidebar | components/layout/DoctorSidebar.tsx | DoctorLayout |
| AdminSidebar | components/layout/AdminSidebar.tsx | AdminLayout |
| Footer | components/layout/Footer.tsx | PublicLayout |

### Common / Utility Components

| Component | Location | Used In |
|---|---|---|
| AuthGuard | components/auth/AuthGuard.tsx | UserAppLayout |
| ErrorBoundary | components/common/ErrorBoundary.tsx | All layouts |
| GlassCard | components/common/GlassCard.tsx | Dashboard, Chat, Onboarding |
| PageHero | components/common/PageHero.tsx | Public pages |
| SectionTitle | components/common/SectionTitle.tsx | Public pages, Settings |
| AvatarDisplay | components/common/AvatarDisplay.tsx | Profile, Doctor cards, Chat |
| PushNotificationPrompt | components/common/PushNotificationPrompt.tsx | Dashboard (first visit) |
| MoodReminder | components/MoodReminder.tsx | Dashboard |
| PWARegister | components/PWARegister.tsx | Root layout |

### Dashboard Components

| Component | Location | Used In |
|---|---|---|
| WellnessScoreCard | components/dashboard/WellnessScoreCard.tsx | Dashboard |
| MoodLogCard | components/dashboard/MoodLogCard.tsx | Dashboard |
| AIInsights | components/dashboard/AIInsights.tsx | Dashboard |
| InsightCard | components/dashboard/InsightCard.tsx | Dashboard, Progress |
| QuickActions | components/dashboard/QuickActions.tsx | Dashboard |
| TrendPreview | components/dashboard/TrendPreview.tsx | Dashboard |
| RealTimeMetrics | components/dashboard/RealTimeMetrics.tsx | Dashboard (admin view) |

### Chat Components

| Component | Location | Used In |
|---|---|---|
| ChatWindow | components/chat/ChatWindow.tsx | /chat, /vent |
| ChatBubble | components/chat/ChatBubble.tsx | ChatWindow |
| ChatInput | components/chat/ChatInput.tsx | ChatWindow |
| VoiceAssistant | components/chat/VoiceAssistant.tsx | /chat |

### Chart Components

| Component | Location | Used In |
|---|---|---|
| MoodTrendChart | components/charts/MoodTrendChart.tsx | /progress, /report |
| AssessmentScoreChart | components/charts/AssessmentScoreChart.tsx | /progress, /assessment/results |
| SessionFrequencyChart | components/charts/SessionFrequencyChart.tsx | /progress, /report |
| WellnessRadarChart | components/charts/WellnessRadarChart.tsx | /report |

### Doctor Components

| Component | Location | Used In |
|---|---|---|
| DoctorCard | components/doctor/DoctorCard.tsx | /doctors |
| DoctorProfileHeader | components/doctor/DoctorProfileHeader.tsx | /doctors/[id] |
| DoctorReviewList | components/doctor/DoctorReviewList.tsx | /doctors/[id] |
| AvailabilityCalendar | components/doctor/AvailabilityCalendar.tsx | /doctors/[id]/book |
| PhotoUpload | components/doctor/PhotoUpload.tsx | /doctors/register, /doctor-profile |

### Booking Components

| Component | Location | Used In |
|---|---|---|
| BookingWidget | components/bookings/BookingWidget.tsx | /doctors/[id]/book |
| BookingCard | components/bookings/BookingCard.tsx | /bookings |
| BookingStatusBadge | components/bookings/BookingStatusBadge.tsx | /bookings, /bookings/[id] |
| CouponInput | components/bookings/CouponInput.tsx | /doctors/[id]/book |
| PaymentSummary | components/bookings/PaymentSummary.tsx | /doctors/[id]/book, /bookings/[id]/invoice |

### Journal Components

| Component | Location | Used In |
|---|---|---|
| JournalEditor | components/journal/JournalEditor.tsx | /journal |
| JournalEntryCard | components/journal/JournalEntryCard.tsx | /journal |

### Settings Components

| Component | Location | Used In |
|---|---|---|
| TwoFactorSetup | components/settings/TwoFactorSetup.tsx | /settings |
| ConsentBlock | components/settings/ConsentBlock.tsx | /settings, /onboarding |
| NotificationPreferences | components/settings/NotificationPreferences.tsx | /settings |
| PrivacyControls | components/settings/PrivacyControls.tsx | /settings |

### Assessment Components

| Component | Location | Used In |
|---|---|---|
| AssessmentQuestion | components/assessment/AssessmentQuestion.tsx | /assessment |
| AssessmentProgress | components/assessment/AssessmentProgress.tsx | /assessment |
| ResultSummaryCard | components/assessment/ResultSummaryCard.tsx | /assessment/results |

### Onboarding Components

| Component | Location | Used In |
|---|---|---|
| OnboardingStep | components/onboarding/OnboardingStep.tsx | /onboarding |
| GoalSelector | components/onboarding/GoalSelector.tsx | /onboarding |
| ConcernPicker | components/onboarding/ConcernPicker.tsx | /onboarding |
| ConsentGate | components/onboarding/ConsentGate.tsx | /onboarding |

### Admin Components

| Component | Location | Used In |
|---|---|---|
| AdminUserTable | components/admin/AdminUserTable.tsx | /admin |
| AdminDoctorTable | components/admin/AdminDoctorTable.tsx | /admin |
| ModerationQueue | components/admin/ModerationQueue.tsx | /admin |
| FlaggedContentCard | components/admin/FlaggedContentCard.tsx | /admin |
| SystemHealthPanel | components/admin/SystemHealthPanel.tsx | /admin, /developer |
| FeatureFlagToggle | components/admin/FeatureFlagToggle.tsx | /developer |
| AuditLogViewer | components/admin/AuditLogViewer.tsx | /admin |

### Landing Components

| Component | Location | Used In |
|---|---|---|
| HeroSection | components/landing/HeroSection.tsx | / |
| FeatureGrid | components/landing/FeatureGrid.tsx | / |
| TestimonialCarousel | components/landing/TestimonialCarousel.tsx | / |
| PricingTable | components/landing/PricingTable.tsx | /pricing |
| CTABanner | components/landing/CTABanner.tsx | /, /for-doctors |

---

## CHUNK 5 — Page-to-API Mapping

### Public Pages
| Page | APIs Used |
|---|---|
| / | None (static) |
| /pricing | GET /api/subscriptions/plans |
| /for-doctors | None (static) |
| /for-institutions | None (static) |

### Auth Pages
| Page | APIs Used |
|---|---|
| /login | POST /api/auth/login, POST /api/auth/refresh |
| /signup | POST /api/auth/register, POST /api/auth/verify-email |
| /doctor-login | POST /api/doctor-auth/login |
| /doctors/register | POST /api/doctor-auth/register, POST /api/upload/photo |
| /forgot-password | POST /api/auth/forgot-password, POST /api/auth/reset-password |

### Onboarding
| Page | APIs Used |
|---|---|
| /onboarding | GET/POST /api/intake, POST /api/consent, PATCH /api/auth/profile |

### User App Pages
| Page | APIs Used |
|---|---|
| /dashboard | GET /api/mood/recent, GET /api/assessments/latest, GET /api/chat/insights, GET /api/care-path |
| /chat | POST /api/chat/message, GET /api/chat/sessions, GET /api/chat/history/:sessionId, WebSocket /ws/chat |
| /vent | POST /api/chat/message (anonymous mode) |
| /assessment | GET /api/assessments/types, POST /api/assessments/submit |
| /assessment/results | GET /api/assessments/:id/results, GET /api/care-path/recommendations |
| /journal | GET /api/journal, POST /api/journal, PATCH /api/journal/:id, DELETE /api/journal/:id |
| /doctors | GET /api/doctors, GET /api/doctors/search, GET /api/doctors/filters |
| /doctors/[id] | GET /api/doctors/:id, GET /api/doctors/:id/reviews, GET /api/doctors/:id/availability |
| /doctors/[id]/book | GET /api/doctors/:id/slots, POST /api/bookings, POST /api/payments/initiate, POST /api/coupons/validate |
| /bookings | GET /api/bookings |
| /bookings/[id] | GET /api/bookings/:id |
| /bookings/[id]/messages | GET /api/messages/:bookingId, POST /api/messages, WebSocket /ws/messages |
| /bookings/[id]/intake | GET /api/intake/:bookingId, POST /api/intake/:bookingId |
| /bookings/[id]/summary | GET /api/sessions/:bookingId/summary |
| /bookings/[id]/invoice | GET /api/payments/:bookingId/invoice |
| /session/[roomId] | GET /api/sessions/:roomId/token (Daily.co), WebSocket /ws/session |
| /progress | GET /api/mood/history, GET /api/assessments/history, GET /api/sessions/history |
| /report | GET /api/reports/generate, GET /api/reports/list, POST /api/reports/export |
| /care-path | GET /api/care-path, GET /api/programs |
| /programs | GET /api/programs |
| /programs/[id] | GET /api/programs/:id, POST /api/programs/:id/enroll |
| /forum | GET /api/forum/posts, POST /api/forum/posts, POST /api/forum/posts/:id/reply |
| /groups | GET /api/groups (future) |
| /notifications | GET /api/notifications, PATCH /api/notifications/:id/read |
| /settings | GET /api/auth/profile, PATCH /api/auth/profile, GET/POST /api/consent, POST /api/2fa/setup, DELETE /api/auth/account |
| /profile | GET /api/auth/profile, PATCH /api/auth/profile, POST /api/upload/avatar |
| /upgrade | GET /api/subscriptions/plans, POST /api/subscriptions/subscribe, POST /api/payments/initiate |
| /search | GET /api/search?q= |

### Doctor Pages
| Page | APIs Used |
|---|---|
| /doctor-dashboard | GET /api/doctor/appointments, GET /api/doctor/patients, GET /api/doctor/earnings, GET /api/doctor/messages |
| /doctor-profile | GET /api/doctor/profile, PATCH /api/doctor/profile, POST /api/upload/photo |
| /doctor-pricing | GET /api/doctor/pricing, PATCH /api/doctor/pricing |

### Admin Pages
| Page | APIs Used |
|---|---|
| /admin | GET /api/admin/users, GET /api/admin/doctors, GET /api/admin/flags, GET /api/admin/analytics, GET /api/admin/audit-logs |
| /developer | GET /api/admin/system-health, GET /api/admin/feature-flags, PATCH /api/admin/feature-flags, GET /api/admin/logs |

---

## CHUNK 6 — Page State Strategy

Each major page must handle four states consistently: loading, empty, error, and protected route behavior.

### Dashboard (/dashboard)
- Loading: Skeleton cards for WellnessScore, MoodLog, AIInsights, QuickActions
- Empty: First-time user prompt — "Complete your first mood check-in" with CTA
- Error: Toast notification + retry button, fallback to cached data if available
- Protected: Redirect to /login if no valid session; redirect to /onboarding if profile incomplete

### Chat (/chat)
- Loading: Skeleton chat bubbles, typing indicator on AI response
- Empty: Welcome message with suggested prompts ("How are you feeling today?")
- Error: "Connection lost" inline banner with reconnect button; queue messages locally
- Protected: Redirect to /login; session expiry shows modal not full redirect

### Assessment (/assessment)
- Loading: Skeleton question card with progress bar
- Empty: Assessment type selector (PHQ-9, GAD-7, custom)
- Error: Save progress locally, allow resume; show error toast
- Protected: Redirect to /login

### Assessment Results (/assessment/results)
- Loading: Skeleton score card + recommendation list
- Empty: "No results yet — take your first assessment" with CTA
- Error: Retry fetch, show cached last result if available
- Protected: Redirect to /login

### Doctor Listing (/doctors)
- Loading: Grid of skeleton DoctorCards (6–9 cards)
- Empty: "No doctors match your filters" with reset filters CTA
- Error: Toast + retry; show last cached list
- Protected: Redirect to /login

### Doctor Profile (/doctors/[id])
- Loading: Skeleton profile header, skeleton review list
- Empty: N/A (404 if doctor not found)
- Error: Full-page error with back button
- Protected: Redirect to /login

### Booking Flow (/doctors/[id]/book)
- Loading: Skeleton calendar + slot picker
- Empty: "No available slots this week" with next available date shown
- Error: Payment failure screen with retry + support link
- Protected: Redirect to /login; incomplete profile prompts intake first

### My Bookings (/bookings)
- Loading: Skeleton BookingCards list
- Empty: "No bookings yet — find a therapist" with CTA to /doctors
- Error: Toast + retry
- Protected: Redirect to /login

### Session Room (/session/[roomId])
- Loading: "Connecting to session..." full-screen overlay
- Empty: N/A (invalid room shows error)
- Error: "Session unavailable" with contact support link
- Protected: Redirect to /login; validate roomId ownership server-side

### Progress (/progress)
- Loading: Skeleton charts (mood trend, assessment history)
- Empty: "Start tracking to see your progress" with mood log CTA
- Error: Toast + retry; show partial data if some charts load
- Protected: Redirect to /login

### Report (/report)
- Loading: Skeleton report viewer
- Empty: "No reports generated yet" with generate CTA
- Error: PDF generation failure toast with retry
- Protected: Redirect to /login

### Journal (/journal)
- Loading: Skeleton entry list + editor
- Empty: "Your journal is empty — write your first entry" with CTA
- Error: Auto-save failure banner; local draft preserved
- Protected: Redirect to /login

### Forum (/forum)
- Loading: Skeleton post cards
- Empty: "Be the first to post" with create post CTA
- Error: Toast + retry
- Protected: Read-only for unauthenticated (optional); post requires login

### Settings (/settings)
- Loading: Skeleton form sections
- Empty: N/A (always has content)
- Error: Save failure toast with retry; no data loss
- Protected: Redirect to /login

### Admin Console (/admin)
- Loading: Skeleton tables
- Empty: "No flagged content" / "No users match filter"
- Error: Toast + retry per section
- Protected: Redirect to /login; role check — non-admin gets 403 page

### Doctor Dashboard (/doctor-dashboard)
- Loading: Skeleton appointment list, earnings card
- Empty: "No appointments yet — your profile is live" with profile link
- Error: Toast + retry per widget
- Protected: Redirect to /doctor-login if no doctor session

---

## CHUNK 7 — Mobile-First Structure

These pages require special mobile-first treatment due to interaction complexity or primary mobile usage patterns.

### /onboarding
- Full-screen step layout, one question per screen
- Large tap targets for goal/concern selectors
- Swipe-forward gesture support between steps
- Progress bar fixed at top
- No keyboard overlap on input fields (scroll-into-view)
- Back button = previous step, not browser back

### /chat
- Chat input pinned to bottom above keyboard
- Keyboard-aware layout (viewport resize handling)
- Bubble scroll anchored to bottom on new message
- Voice input button prominent on mobile
- Session list accessible via drawer, not sidebar
- Crisis banner fixed at top when triggered

### /dashboard
- Single-column card stack on mobile
- WellnessScore card full-width at top
- QuickActions as horizontal scroll row
- MoodLogCard as sticky bottom sheet trigger
- BottomNav replaces sidebar entirely

### /doctors (listing)
- Single-column DoctorCard list on mobile
- Filter/sort as bottom sheet drawer
- Search bar sticky at top
- Infinite scroll (not pagination)
- Map view toggle hidden on mobile (desktop only)

### /doctors/[id]/book (booking flow)
- Calendar as horizontal week-strip on mobile (not full month grid)
- Slot picker as scrollable horizontal chips
- Payment summary as collapsible bottom sheet
- Coupon input below payment summary
- Confirm button fixed at bottom

### /progress and /report
- Charts horizontally scrollable on mobile
- Date range picker as bottom sheet
- Export/download button prominent
- Tab navigation for switching between mood/assessment/session views
- PDF viewer replaced with native share sheet on mobile

### /session/[roomId]
- Video tiles stacked vertically on mobile
- Controls (mute, camera, end) fixed at bottom
- Chat panel as slide-up drawer
- Landscape mode supported for video

### /forum
- Single-column post feed
- Compose button as FAB (floating action button) bottom-right
- Reply thread as full-screen modal on mobile

### /bookings/[id]/messages
- Full-screen message thread
- Input pinned to bottom
- Keyboard-aware scroll behavior (same as /chat)

---

## CHUNK 8 — Frontend Module Boundaries

The frontend should be organized by domain/feature, not by file type. Each domain owns its pages, components, hooks, and types.

### Domain Structure

```
frontend/
├── app/                        → Next.js App Router pages (thin shells, delegate to features)
├── components/
│   ├── layout/                 → Shared layout shells (Navbar, Sidebar, BottomNav, Footer)
│   ├── common/                 → Truly shared primitives (ErrorBoundary, GlassCard, Avatar)
│   ├── ui/                     → Base design system (Button, Input, Card, Badge, Dialog)
│   ├── landing/                → Public marketing components
│   ├── auth/                   → Auth forms, guards, verification UI
│   ├── onboarding/             → Onboarding wizard steps
│   ├── dashboard/              → Dashboard widgets
│   ├── chat/                   → Chat UI (bubbles, input, voice)
│   ├── assessment/             → Assessment questions, results
│   ├── journal/                → Journal editor, entry list
│   ├── doctor/                 → Doctor cards, profile, availability
│   ├── bookings/               → Booking widget, cards, payment
│   ├── charts/                 → All chart components
│   ├── settings/               → Settings blocks (2FA, consent, privacy)
│   ├── admin/                  → Admin tables, moderation, audit
│   ├── animations/             → Motion/animation wrappers
│   └── resources/              → Resource cards, article viewer
├── hooks/
│   ├── useAuth.ts              → Auth state, token refresh
│   ├── useChat.ts              → Chat session, WebSocket
│   ├── useMood.ts              → Mood log state
│   ├── useBooking.ts           → Booking flow state
│   ├── useDoctor.ts            → Doctor listing/profile
│   ├── useAssessment.ts        → Assessment flow state
│   ├── useNotifications.ts     → Notification polling/push
│   ├── useProgress.ts          → Progress data fetching
│   └── useAdmin.ts             → Admin data fetching
├── context/
│   ├── AuthContext.tsx         → Global user/doctor session
│   ├── ThemeContext.tsx        → Dark/light mode
│   └── LanguageContext.tsx     → i18n locale
├── lib/
│   ├── api.ts                  → Axios/fetch client, interceptors
│   ├── i18n.ts                 → i18n config
│   ├── socket.ts               → WebSocket client
│   └── analytics.ts            → Event tracking
├── types/
│   ├── user.ts
│   ├── doctor.ts
│   ├── booking.ts
│   ├── chat.ts
│   ├── assessment.ts
│   └── admin.ts
└── public/
    ├── sw.js                   → Service worker (PWA)
    └── manifest.json           → PWA manifest
```

### Module Boundary Rules
- Pages in `app/` are thin — they import from `components/` and call hooks
- No API calls directly in page files — all data fetching goes through hooks or server components
- `components/ui/` has zero business logic — pure presentational primitives
- `components/common/` is shared across all domains — no domain-specific imports
- Each domain component folder is self-contained — no cross-domain component imports except through `common/` or `ui/`
- Admin components never import from user-facing domain components

---

## CHUNK 9 — Priority Order

### Critical Now (P0) — Core product loop, must work before anything else

Pages:
- / (Landing)
- /login, /signup
- /onboarding
- /dashboard
- /chat
- /assessment, /assessment/results
- /doctors, /doctors/[id]
- /doctors/[id]/book
- /bookings, /bookings/[id]
- /session/[roomId]
- /settings (auth + consent sections only)

Components:
- AuthGuard, UserAppLayout, Navbar, BottomNav
- ChatWindow, ChatBubble, ChatInput
- DoctorCard, BookingWidget, AvailabilityCalendar
- WellnessScoreCard, MoodLogCard, QuickActions
- AssessmentQuestion, ResultSummaryCard
- OnboardingStep, ConsentGate
- ErrorBoundary, GlassCard, Button, Input, Card (all ui/ primitives)

### Important Next (P1) — Completes the user experience loop

Pages:
- /journal
- /progress
- /report
- /care-path
- /programs, /programs/[id]
- /forum
- /notifications
- /profile
- /upgrade
- /bookings/[id]/messages
- /bookings/[id]/intake
- /bookings/[id]/summary
- /bookings/[id]/invoice
- /doctor-dashboard
- /doctor-profile
- /forgot-password

Components:
- JournalEditor, JournalEntryCard
- MoodTrendChart, AssessmentScoreChart, SessionFrequencyChart
- ReportViewer, WellnessRadarChart
- TwoFactorSetup, ConsentBlock, NotificationPreferences
- DoctorProfileHeader, DoctorReviewList
- BookingCard, BookingStatusBadge, PaymentSummary
- InsightCard, TrendPreview, AIInsights
- PricingTable, CTABanner

### Later (P2) — Enhancement, growth, and admin tooling

Pages:
- /admin, /developer
- /groups
- /vent
- /meditation
- /resources
- /student, /therapist
- /for-doctors, /for-institutions
- /doctor-pricing
- /search
- /offline

Components:
- AdminUserTable, AdminDoctorTable, ModerationQueue
- FlaggedContentCard, AuditLogViewer, SystemHealthPanel
- FeatureFlagToggle
- VoiceAssistant (enhancement to chat)
- RealTimeMetrics
- TestimonialCarousel, FeatureGrid
- GoalSelector, ConcernPicker (onboarding enhancements)
- CouponInput (booking enhancement)

---

## Optional Follow-Up Suggestions

These are ideas that could be useful but are NOT part of this document's scope and should NOT be applied yet:

1. Storybook component library — document all ui/ and common/ components with stories
2. Route-level code splitting strategy — define which routes should be lazy-loaded vs preloaded
3. Internationalization page audit — identify which pages need RTL layout support
4. Accessibility audit checklist — per-page ARIA landmark and keyboard nav requirements
5. Animation/transition spec — define page transition patterns (slide, fade) per route group
6. Error page variants — 401, 403, 404, 500 distinct page designs
7. Deep link strategy — define which routes should be shareable/bookmarkable with state
8. Offline-first data strategy — define which pages should work offline via service worker cache

---

*Document version: 1.0 — Frontend Route, Page, Layout & Component Map*
*Scope: Planning only. No code generated. No backend changes. No API redesign.*
