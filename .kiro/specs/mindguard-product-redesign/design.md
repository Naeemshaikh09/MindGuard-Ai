# Design Document: MindGuard Product Redesign

## Overview

This document defines the technical design and information architecture for the MindGuard AI / MindGuard Care product redesign. It covers all 15 areas specified in the requirements: landing page, auth flows, onboarding, user dashboard, AI chat, doctor listing and profile, booking flow, reports, settings/privacy, community forum, doctor dashboard, and the visual design system.

The redesign is implemented on top of the existing Next.js 14 frontend. No backend API changes are required — all redesign work is confined to the frontend layer. The existing component library (shadcn/ui, Tailwind CSS, Lucide icons), design tokens in `globals.css`, and API client (`lib/api.ts`) are preserved and extended.

### Goals

- Establish a consistent information hierarchy across all pages
- Strengthen trust signals and privacy messaging at every entry point
- Improve mobile-first layout and interaction patterns
- Unify the visual design system across patient and doctor experiences
- Ensure all interactive elements meet accessibility minimums

### Non-Goals

- Backend API changes or new endpoints
- Authentication logic changes
- Deployment or infrastructure changes
- New feature development beyond what is specified in requirements

---

## Architecture

### Technology Stack (Existing)

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS v4 + custom design tokens in `globals.css`
- **Component Library**: shadcn/ui (Button, Input, etc.)
- **Icons**: Lucide React
- **State**: React local state + Context (LanguageContext, ThemeContext, SocketContext)
- **API**: Axios client in `lib/api.ts`
- **Auth**: JWT stored in localStorage via `lib/storage.ts`
- **i18n**: Custom `lib/i18n.ts` with EN/HI/MR locale strings

### Page Structure Pattern

Every authenticated page follows this shell:

```
RootLayout (layout.tsx)
  └── LanguageProvider > ThemeProvider > SocketProvider
        ├── Navbar (sticky top, desktop)
        ├── BottomNav (fixed bottom, mobile)
        └── <page content>
              └── AuthGuard (wraps protected pages)
                    └── PageContainer (max-width wrapper)
```

Public pages (landing, login, signup, doctor login/register) omit `AuthGuard` and render their own layout without `Navbar` on mobile.

### Routing Map

```
/                          → Landing page
/login                     → User login
/onboarding                → User signup + onboarding (combined)
/doctor-login              → Doctor login
/doctors/register          → Doctor registration
/dashboard                 → User dashboard
/chat                      → AI chat
/doctors                   → Doctor listing
/doctors/[id]              → Doctor profile
/doctors/[id]/book         → Booking flow
/bookings                  → Booking list
/bookings/[id]/summary     → Booking detail
/bookings/[id]/invoice     → Invoice
/progress                  → Reports & progress
/report                    → Reports page (alias)
/settings                  → Settings & privacy center
/profile                   → User profile
/forum                     → Community forum
/doctor-dashboard          → Doctor dashboard
/doctor-profile            → Doctor profile editor
/journal                   → Journal
/assessment                → PHQ-9 / GAD-7
/care-path                 → Care path recommendation
/programs                  → Recovery programs
```

---

## Components and Interfaces

### Shared Layout Components

#### Navbar (`components/layout/Navbar.tsx`)

Existing component. Redesign changes:
- Add sticky behavior with scroll-triggered background blur (already implemented)
- Unauthenticated state: show logo + "Find Therapist", "Pricing", "For Orgs", "For Doctors" + "Sign In" + "Get Started" CTA
- Authenticated patient state: show primary nav links + "More" dropdown + notifications bell + profile avatar
- Authenticated doctor state: show "Dashboard" + "My Profile" only
- Mobile: hamburger menu opens full-screen overlay with all links

#### BottomNav (`components/layout/BottomNav.tsx`)

Existing component. Redesign changes:
- Patient nav: Home, Chat, Journal, Sessions, More (bottom sheet)
- Doctor nav: Dashboard, Sessions, Patients, Messages, Profile
- "More" bottom sheet: 4-column grid of secondary destinations
- Hidden on: `/`, `/login`, `/onboarding`, `/doctor-login`, `/pricing`, `/for-doctors`, `/for-institutions`, `/session/*`
- Touch targets: minimum 44×44px per item

#### PageContainer (`components/layout/PageContainer.tsx`)

Existing component. Max-width wrapper with responsive horizontal padding. No changes needed.

### New Shared Components

#### TrustBar (`components/common/TrustBar.tsx`)

Reusable horizontal strip showing platform trust signals. Props:
```typescript
interface TrustBarProps {
  variant: 'landing' | 'compact';
  items?: TrustItem[];
}
interface TrustItem {
  icon: React.ReactNode;
  label: string;
  value?: string;
}
```

Default items: verified doctor count, patients helped, DPDP compliance badge, RCI/MCI registered.

#### Stepper (`components/common/Stepper.tsx`)

Multi-step progress indicator. Props:
```typescript
interface StepperProps {
  steps: string[];
  currentStep: number; // 1-indexed
  variant?: 'bar' | 'dots' | 'numbered';
}
```

Used in: onboarding, doctor registration, booking flow.

#### CrisisBanner (`components/common/CrisisBanner.tsx`)

Persistent crisis resource panel. Props:
```typescript
interface CrisisBannerProps {
  variant: 'inline' | 'expanded' | 'floating';
  onDismiss?: () => void;
}
```

Displays iCall (9152987821) and AASRA (9820466627). Expanded variant triggered by crisis detection in chat.

#### EmptyState (`components/common/EmptyState.tsx`)

Standardized empty state component. Props:
```typescript
interface EmptyStateProps {
  emoji: string;
  title: string;
  description: string;
  action?: { label: string; href: string };
}
```

#### PrivacyMessage (`components/common/PrivacyMessage.tsx`)

Reusable privacy reassurance message. Variants: `hero` (prominent), `form` (below form), `compact` (inline).

---

## Data Models

The redesign does not introduce new data models. It consumes existing API responses. The following summarizes the frontend data shapes used across redesigned pages.

### User (from `/api/analytics/dashboard`)
```typescript
interface DashboardUser {
  displayName: string;
  avatar: string;
  wellnessScore: number;        // 0–100
  currentRiskLevel: 'low' | 'moderate' | 'high' | 'critical';
  streakDays: number;
  badges: string[];
}
```

### Doctor (from `/api/doctors` and `/api/doctors/:id`)
```typescript
interface Doctor {
  _id: string;
  name: string;
  category: 'counselor' | 'psychologist' | 'clinical_psychologist' | 'psychiatrist';
  specializations: string[];
  degree: string;
  university: string;
  yearsOfExperience: number;
  bio: string;
  languages: string[];
  sessionFees: { thirtyMin: number; fortyFiveMin: number; sixtyMin: number };
  sessionModes: ('video' | 'audio' | 'chat')[];
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  approachStyle: string;
  sessionExpectations: string;
  photo?: string;
  registrationNumber?: string;
  availability: { day: string; slots: string[] }[];
}
```

### Booking (from `/api/bookings`)
```typescript
interface Booking {
  _id: string;
  doctorId: Doctor;
  date: string;
  time: string;
  duration: number;
  mode: string;
  status: 'upcoming' | 'completed' | 'cancelled';
  sessionLink: string;
  invoiceId: string;
  amount: number;
}
```

### ForumPost (from `/api/forum`)
```typescript
interface ForumPost {
  _id: string;
  authorId: { displayName: string; avatar: string };
  isAnonymous: boolean;
  topic: string;
  content: string;
  reactions: Record<string, number>;
  commentCount: number;
  moderationStatus: 'approved' | 'pending' | 'flagged' | 'removed';
  createdAt: string;
}
```

### ConsentSettings (from `/api/auth/profile`)
```typescript
interface ConsentSettings {
  aiAnalysis: boolean;
  transcriptStorage: boolean;
  whatsappNotifications: boolean;
  reportSharing: boolean;
  trustedContact: boolean;
}
```

---

## Page-by-Page Design

### 1. Landing Page (`/`)

**Layout**: Full-width sections, no PageContainer constraint on hero. Navbar is transparent on load, becomes opaque on scroll.

**Section order** (per Requirement 1.3):
1. Hero — headline, subheadline, dual CTAs ("Get Started" / "Join as a Doctor"), privacy tagline
2. Trust bar — verified doctor count, patients helped, DPDP badge, RCI/MCI signal
3. Value propositions — 3-column grid: AI Support, Verified Doctors, Privacy-First
4. How it works — 3-step horizontal flow (Sign up → Chat / Book → Feel better)
5. Social proof — testimonial cards or aggregate rating
6. Pricing teaser — plan comparison strip with "See full pricing" link
7. Footer CTA — "Start your journey" with email capture or direct signup link
8. Footer — links, legal, "For Institutions" link

**Component tree**:
```
LandingPage
  ├── Navbar (transparent → opaque on scroll)
  ├── HeroSection
  │     ├── Headline + Subheadline
  │     ├── DualCTA (patient + doctor)
  │     └── PrivacyMessage (variant="hero")
  ├── TrustBar (variant="landing")
  ├── ValuePropsSection (3-column grid)
  ├── HowItWorksSection (3-step)
  ├── SocialProofSection
  ├── PricingTeaserSection
  ├── FooterCTASection
  └── Footer
```

**Mobile**: Single-column, hero stacks vertically, trust bar scrolls horizontally, value props stack to 1 column.

**Sticky nav**: Appears after hero section exits viewport. Contains logo + primary links + "Get Started" CTA.

### 2. User Login Page (`/login`)

**Layout**: Split-panel on desktop (brand panel left, form right). Single-column centered card on mobile (≥90% viewport width).

**Component tree**:
```
LoginPage
  ├── BrandPanel (hidden on mobile)
  │     ├── Logo + tagline
  │     └── Trust bullets
  └── FormPanel
        ├── Logo (mobile only)
        ├── Heading "Welcome back"
        ├── GoogleSignInButton
        ├── Divider "or sign in with email"
        ├── EmailPhoneInput
        ├── PasswordInput (with show/hide toggle)
        ├── ForgotPasswordLink
        ├── PrivacyMessage (variant="compact")
        ├── LoginCTA (with loading state)
        ├── SignupLink
        └── TwoFAStep (conditional, same-page transition)
```

**Interaction states**:
- Submit: CTA shows spinner, disabled during request
- Error: inline message below relevant field, email field value preserved
- 2FA: form slides/fades to OTP input without page reload

### 3. User Signup / Onboarding (`/onboarding`)

The existing onboarding page combines signup and profile setup. The redesign restructures it into two logical phases:

**Phase A — Account Creation** (Steps 1–3, existing):
1. Avatar selection + gender
2. Display name, email, phone, age group
3. Password + consent checkbox

**Phase B — Mental Health Onboarding** (Steps 4–8, new):
4. Welcome + intent selection (AI support / Doctor booking / Both)
5. Mental health goals (multi-select)
6. Current challenges (multi-select)
7. Preferred support type confirmation
8. Notification preferences + completion celebration

**Stepper**: Visible progress bar at top showing current step / total. Each step is a full-screen card on mobile.

**Data persistence**: Each step saves to localStorage key `onboarding_progress` before advancing. On return, resumes from last incomplete step.

**Skip**: Optional steps (goals, challenges, demographics) show a "Skip for now" link.

**Completion screen**: Shows stated goals summary + first recommended action CTA.

### 4. Doctor Login (`/doctor-login`) and Registration (`/doctors/register`)

**Doctor Login**:
- Same split-panel layout as user login
- Role-specific messaging: "Welcome back, Doctor" heading
- Professional visual tone: slightly more formal typography weight
- Links to doctor registration

**Doctor Registration** (multi-step):
```
Step 1: Personal Information
  - Name, email, phone, password
Step 2: Professional Credentials
  - Category, degree, institution, registration number, years of experience
  - Inline format validation on registration number field
Step 3: Document Upload
  - Degree certificate, registration certificate, government ID
  - File name confirmation + success indicator per upload
Step 4: Verification Status Page
  - Summary of submitted info
  - "Under Review" status with 48-hour timeline
  - Next steps explanation
```

**Progress restoration**: Registration step saved to localStorage. On return, restores to last completed step.

**Trust indicators on signup page**: Doctor count, average earnings, patient satisfaction score.

### 5. User Dashboard (`/dashboard`)

**Layout**: 3-column grid on desktop (2fr + 1fr), single-column on mobile.

**Information hierarchy** (per Requirement 6.1):
1. Greeting + wellness score (top of left column)
2. Session reminder card (if upcoming session within 24h)
3. Action center — 4 quick-access shortcuts
4. Wellness overview — score bar + 7-day sparkline + last assessment
5. AI insights card
6. Recent journal entries
7. Recommended next steps / contextual recommendation

**Right column** (desktop): Upcoming session, mood log, my therapist, care path widget, active program, quick support, badges, daily tip, upgrade prompt.

**Session reminder**: Appears at top of dashboard when session is within 24 hours. Shows doctor name, time, "Join Session" CTA.

**Contextual recommendation**: When no upcoming session, shows card suggesting AI chat or doctor booking based on onboarding preferences.

**Streak indicator**: Displayed in header row alongside risk level badge.

### 6. AI Chat Page (`/chat`)

**Layout**: Fixed header + scrollable message area + fixed composer. On desktop: chat area (1.3fr) + support panel (0.7fr) side by side.

**Component tree**:
```
ChatPage
  ├── Navbar
  └── ChatLayout
        ├── ChatHeader (fixed)
        │     ├── SessionContextIndicator (topic/mood tag)
        │     └── NewSessionButton
        ├── MessageArea (scrollable)
        │     ├── ChatBubble[] (user + AI)
        │     └── TypingIndicator (streaming state)
        ├── CrisisBanner (collapsible, always accessible)
        └── Composer (fixed bottom)
              ├── TextInput
              ├── VoiceInputButton
              └── SendButton
```

**Streaming**: AI responses render token-by-token via SSE. Typing indicator shows from message send until first token arrives.

**Crisis detection**: When triggered, `CrisisBanner` expands to full state before/alongside AI response. Shows iCall and AASRA numbers prominently.

**Voice input**: `VoiceAssistant` component lazy-loaded on first activation. Recording state shown with pulsing red indicator.

**Support panel** (desktop sidebar / mobile collapsible): Quick access to mood log, journal, crisis resources, session history.

**Keyboard handling** (mobile): Composer uses `position: sticky` with `bottom: env(safe-area-inset-bottom)` to stay above keyboard.

**Error state**: When AI service unavailable, shows error card in message area with retry button and crisis resource link.

### 7. Doctor Listing Page (`/doctors`)

**Layout**: Filter panel + results grid. On desktop: inline filter panel above grid. On mobile: filter panel behind "Filter" button that opens a bottom sheet.

**Filter dimensions**: Specialization/category, language, session fee range, availability (day/time), session format.

**Debounce**: Filter changes debounce API calls by 300ms.

**AI-recommended section**: When assessment data available in localStorage, shows up to 3 matched doctors at top of listing, visually distinguished with a "Recommended for you" label and subtle brand-color border.

**Doctor card information hierarchy** (per Requirement 8.3):
1. Profile photo (with verified badge overlay)
2. Name + specialization + degree
3. Rating + review count + years experience
4. Specialization tags
5. Languages + session modes
6. Session fee (starting from)
7. "View Profile" + "Book" CTAs

**Empty state**: When zero results, shows `EmptyState` component with "Broaden your filters" suggestion and "Chat with AI instead" CTA.

**Pagination**: "Load more" button appends results. Does not replace existing list.

**Trust indicators**: Verified badge on each card + completed session count.

### 8. Doctor Profile Page (`/doctors/[id]`)

**Layout**: 2-column on desktop (main content + sticky booking widget). Single-column on mobile with sticky "Book Now" bar at bottom.

**Information hierarchy** (per Requirement 9.1):
1. Profile photo + name + verified badge + specialization + rating summary
2. Credentials section (degree, institution, registration number, years)
3. "About My Approach" section (therapeutic style in plain language)
4. Languages + session modes
5. Fees for all durations (30/45/60 min)
6. Real-time availability preview (next 3 slots)
7. Patient reviews (aggregate + 3 most recent)

**Credentials section**: Structured cards, not plain text. Each credential item has an icon, label, value, and verification badge.

**Availability preview**: Shows next 3 available slots with "Book Now" CTA that initiates booking flow.

**Not accepting patients**: Shows "Not accepting new patients" indicator + waitlist option + "Browse similar doctors" link.

**Mobile sticky CTA**: Fixed bottom bar with "Book Session — ₹{fee}" visible at all scroll positions.

### 9. Booking Flow (`/doctors/[id]/book`)

**Steps** (per Requirement 10.1):
1. Select date and time slot
2. Select session duration and format + reason
3. Review booking summary
4. Payment
5. Confirmation

**Persistent summary panel**: Desktop sidebar shows selected doctor, date, time, duration, total fee throughout all steps. Mobile: collapsible summary at top of each step.

**Slot states**: Available (white), selected (primary color), unavailable (gray, disabled).

**Fee breakdown**: Session fee + platform fee (if any) + GST (18%) shown before payment initiation.

**Confirmation page**: Booking details + "Add to Google Calendar" + session join instructions + link to bookings list + invoice link.

**Concurrent booking conflict**: If selected slot becomes unavailable during flow, inline error message prompts slot re-selection without losing other selections.

**Mobile**: Each step is full-screen with "Next" CTA and "Back" navigation.

### 10. Reports and Progress Page (`/progress`)

**Layout**: Single-column with section cards. Charts use `recharts` (already in codebase).

**Section order** (per Requirement 11.1):
1. "Next Recommended Action" card (top priority)
2. Overall wellness score trend (line chart)
3. Mood timeline (interactive, selectable range: 7d / 30d / 90d)
4. Assessment history (PHQ-9 + GAD-7 trend lines with score labels)
5. Session summaries (cards with doctor name, date, duration, AI summary)
6. Journal activity (heatmap or bar chart)
7. Emotional journey timeline (significant events)

**Download Report CTA**: Triggers PDF generation. Shows loading state, then downloads when ready.

**Mobile charts**: Wrapped in `overflow-x-auto` container to allow horizontal scroll without truncating data.

**Mood timeline**: Data points labeled by date. Clicking a point shows mood details in a tooltip.

### 11. Profile, Settings, and Privacy Center (`/settings`)

**Layout**: Tabbed navigation on desktop (left sidebar tabs). Stacked section list on mobile with chevron indicators.

**Top-level sections**:
1. Profile (display name, avatar, age group, gender)
2. Privacy & Consent (Privacy Center)
3. Security (password, 2FA, active sessions, logout all)
4. Notifications (granular toggles per type × channel)
5. Subscription (current plan, upgrade CTA)

**Privacy Center** (per Requirement 12.2):
- Individual toggles for: AI analysis opt-in, transcript storage, WhatsApp notifications, report sharing, trusted contact
- Each toggle shows current state + last changed timestamp
- Change confirmation shown inline, state reflected immediately without page reload
- "Download My Data" CTA
- "Delete My Account" with multi-step confirmation flow

**Security section**: Change password form, 2FA setup/disable, active sessions list with "Revoke" per session, "Log out of all devices" button.

**Notification preferences**: Matrix of notification types × channels (push / email / WhatsApp). Each cell is an independent toggle.

### 12. Community and Forum (`/forum`)

**Layout**: Single-column feed with sticky category filter tabs at top.

**Component tree**:
```
ForumPage
  ├── SafetyBanner (crisis resources + community guidelines link)
  ├── CategoryFilterTabs
  ├── PostComposer (inline expandable)
  │     ├── TextInput (expands on focus)
  │     ├── TopicTagSelector
  │     └── SubmitButton
  ├── PostFeed
  │     └── PostCard[]
  │           ├── AuthorInfo (anonymized option)
  │           ├── TopicTag
  │           ├── PostContent (truncated + "Read more")
  │           ├── ReactionBar
  │           ├── CommentCount
  │           ├── ReportAction
  │           └── CommentThread (inline expandable)
  │                 └── ReplyComposer (1 level deep)
  └── MobileComposerFAB (floating action button, mobile only)
```

**Optimistic UI**: Post appears in feed immediately with pending indicator. Updates to confirmed state on server response.

**Moderation**: Flagged posts (3+ reports or AI flag) show "This post is under review" placeholder. Moderation visibility badge on reviewed posts.

**Mobile composer**: FAB opens bottom sheet composer on tap.

**Safety banner**: Persistent at top with link to crisis resources and community guidelines.

### 13. Doctor Dashboard (`/doctor-dashboard`)

**Layout**: 2-column on desktop (main content + sidebar). Single-column on mobile.

**Information hierarchy** (per Requirement 14.1):
1. Today's session timeline (top priority)
2. Upcoming sessions list
3. Patient summary cards
4. Availability manager shortcut
5. Earnings panel

**Today's timeline**: Shows session start times, patient display names, session format, "Join Session" CTA (active within 15 minutes of start).

**Empty state**: When no sessions today, shows `EmptyState` with shortcut to Availability Manager.

**Patient summary**: Active patients with last session date, next session date, links to intake form and session notes.

**Earnings panel**: Total earnings (current month), pending payout, last payout date, link to full earnings history.

**Verification status**: Prominent indicator showing which verification layers are complete/pending.

**Notification center**: New booking requests, session reminders, patient messages, verification updates.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

This feature is a UX/product redesign. Most acceptance criteria describe specific UI states, layouts, and interaction patterns that are best validated with example-based tests. However, five universal properties have been identified that hold across all valid inputs and are suitable for property-based testing.

### Property 1: Mobile Touch Target Size

*For any* interactive element (button, link, nav item) rendered on a mobile viewport (width ≤ 768px), its rendered bounding box SHALL have both width and height of at least 44px.

**Validates: Requirements 1.5, 15.7**

### Property 2: Password Strength Monotonicity

*For any* password string P, the computed strength score SHALL be a value in {0, 1, 2, 3, 4}. Furthermore, for any two passwords P1 and P2 where P2 is formed by appending one or more characters to P1, the strength score of P2 SHALL be greater than or equal to the strength score of P1.

**Validates: Requirements 3.3**

### Property 3: Onboarding Step Data Round-Trip

*For any* onboarding step and any valid step data object, saving the step data to localStorage and then reading it back SHALL produce an object that is deeply equal to the original data object.

**Validates: Requirements 5.3**

### Property 4: Consent Toggle Round-Trip

*For any* consent setting key and any boolean value, toggling the setting to that value and then reading the displayed state SHALL reflect the new value immediately, without requiring a page reload.

**Validates: Requirements 12.3**

### Property 5: Focus State Contrast Ratio

*For any* interactive element with a defined focus state, the contrast ratio between the focus indicator color and its immediate background SHALL be at least 3:1, as defined by WCAG 2.1 SC 1.4.11.

**Validates: Requirements 15.7**

---

## Error Handling

### Network Errors

All API calls use the existing Axios client with interceptors. The redesign standardizes error display:

- **Form submissions**: Inline error message below the relevant field or at the top of the form. Never clear field values on error.
- **Page-level data fetch failures**: Show an error card with a "Retry" button. Use the existing `ErrorBoundary` component.
- **AI chat unavailable**: Show error state in message area with retry + crisis resource link (Requirement 7.9).
- **Booking slot conflict**: Inline message in slot selection step, prompt re-selection without losing other data (Requirement 10.7).

### Loading States

- **CTA buttons**: Show spinner + disabled state during async operations (Requirement 2.4).
- **Page data**: Use skeleton cards (`.skeleton` CSS class, already defined) that render on first paint.
- **Doctor listing**: Skeleton grid of 6 cards while loading.
- **Charts**: Skeleton placeholder at chart dimensions while data loads.

### Empty States

All list views use the `EmptyState` component with contextual suggestions:
- Doctor listing (no results): Broaden filters + Chat with AI CTA
- Doctor dashboard (no sessions today): Add availability shortcut
- Bookings list (no bookings): Browse doctors CTA
- Forum feed (no posts): Be the first to post CTA

### Optimistic UI

Forum post submission uses optimistic UI (Requirement 13.3):
1. Post appended to feed immediately with `pending` visual indicator
2. On server success: indicator removed, post confirmed
3. On server error: post removed from feed, error toast shown, composer restored with original content

---

## Testing Strategy

### Dual Testing Approach

Unit tests cover specific examples, edge cases, and error conditions. Property tests cover universal properties that hold across all inputs.

### Unit Tests (Example-Based)

Focus areas:
- **Auth flows**: Login form validation, error display, 2FA transition
- **Onboarding**: Step progression, skip behavior, completion redirect
- **Doctor listing**: Filter application, empty state, pagination
- **Booking flow**: Step transitions, slot selection, fee calculation, confirmation
- **Forum**: Post submission, optimistic UI, moderation placeholder
- **Settings**: Consent toggle state, security section actions

Each test uses concrete examples with specific inputs and expected outputs. Avoid testing implementation details — test observable behavior.

### Property-Based Tests

Use **fast-check** (TypeScript-compatible PBT library) for all property tests. Minimum 100 iterations per property.

**Property 1 — Touch Target Size**
```
Feature: mindguard-product-redesign, Property 1: Mobile touch target size
```
Generate random interactive element configurations. Render at 375px viewport width. Assert bounding box ≥ 44×44px for all interactive elements.

**Property 2 — Password Strength Monotonicity**
```
Feature: mindguard-product-redesign, Property 2: Password strength monotonicity
```
Generate random password strings. Assert strength score is in {0,1,2,3,4}. Generate pairs (P1, P2) where P2 = P1 + arbitrary suffix. Assert strength(P2) ≥ strength(P1).

**Property 3 — Onboarding Round-Trip**
```
Feature: mindguard-product-redesign, Property 3: Onboarding step data round-trip
```
Generate random onboarding step data objects (varying field values, optional fields present/absent). Save to localStorage. Read back. Assert deep equality.

**Property 4 — Consent Toggle Round-Trip**
```
Feature: mindguard-product-redesign, Property 4: Consent toggle round-trip
```
Generate random consent setting keys and boolean values. Apply toggle. Read displayed state. Assert displayed state matches applied value.

**Property 5 — Focus Contrast Ratio**
```
Feature: mindguard-product-redesign, Property 5: Focus state contrast ratio
```
Generate random interactive elements from the design system. Compute contrast ratio between focus ring color (`hsl(245 82% 70%)`) and background. Assert ratio ≥ 3:1.

### Integration Tests

- Landing page section order and content presence
- Login/signup flows end-to-end (existing e2e tests in `frontend/tests/e2e/`)
- Doctor listing filter + results update
- Booking flow full path (slot → payment → confirmation)
- Forum post submission and moderation placeholder

### Accessibility Tests

- All interactive elements have accessible labels (`aria-label` or visible text)
- Focus order follows visual reading order
- Color is not the sole means of conveying information (error states use icon + text + color)
- Crisis resources are reachable via keyboard navigation

---

## Visual Design System

The design system is already partially defined in `globals.css`. The redesign formalizes and extends it.

### Spacing Scale (8px base unit)

| Token | Value | Usage |
|---|---|---|
| `space-1` | 4px | Icon gaps, tight inline spacing |
| `space-2` | 8px | Component internal padding (compact) |
| `space-3` | 12px | Component internal padding (standard) |
| `space-4` | 16px | Card padding, section gaps |
| `space-6` | 24px | Section internal spacing |
| `space-8` | 32px | Section vertical padding |
| `space-12` | 48px | Page section gaps |
| `space-16` | 64px | Major section separators |

### Typography Scale

| Role | Size | Weight | Usage |
|---|---|---|---|
| `text-xs` | 12px | 500–700 | Labels, captions, metadata |
| `text-sm` | 14px | 500–700 | Body text, card content |
| `text-base` | 16px | 600–800 | Subheadings, emphasized body |
| `text-lg` | 18px | 700–800 | Page subheadings |
| `text-xl` | 20px | 800 | Page headings (mobile) |
| `text-2xl` | 24px | 800 | Page headings (desktop) |
| `text-3xl` | 32px | 800 | Hero headlines |

Single typeface: Inter (already loaded via `next/font/google`).

### Color System

| Token | Value | Usage |
|---|---|---|
| `--brand-500` | `#6c63ff` | Primary brand, CTAs, verified badges |
| `--brand-600` | `#5a4de8` | CTA hover state |
| `primary` | `hsl(245 82% 70%)` | Interactive elements, focus rings |
| `accent` | `hsl(245 82% 97%)` | Active nav items, selected states |
| Emerald-500 | `#10b981` | Success, verified badges, positive states |
| Amber-400 | `#fbbf24` | Warning, star ratings |
| Red-500 | `#ef4444` | Error states, crisis alerts ONLY |
| Slate-50–900 | Gray scale | Backgrounds, text, borders |

**Trust-focused color rule** (Requirement 15.5): Primary brand color used for CTAs, verified badges, Trust_Indicators. Red reserved exclusively for error states and crisis alerts.

### Card Pattern

```css
/* Standard card */
border-radius: 16px;  /* --radius + 4px */
box-shadow: var(--shadow-sm);
background: #ffffff;
border: 1px solid hsl(var(--border));

/* Modal / bottom sheet surface */
border-radius: 24px;  /* top corners only for bottom sheets */
box-shadow: var(--shadow-xl);
```

### Shadow / Elevation Levels

| Level | Token | Usage |
|---|---|---|
| 0 | none | Flat elements, inline items |
| 1 | `--shadow-sm` | Cards, list items |
| 2 | `--shadow-md` | Dropdowns, popovers |
| 3 | `--shadow-xl` | Modals, bottom sheets |
| Brand | `--shadow-brand` | Primary CTA buttons |

### Interactive States

All interactive elements define these states:

| State | Visual Treatment |
|---|---|
| Default | Base color, no shadow |
| Hover | Slightly darker background or border, `translateY(-1px)` on cards |
| Focus | 2px solid `hsl(var(--primary))` outline, 2px offset |
| Active | `scale(0.97)` transform, slightly darker |
| Disabled | 40% opacity, `cursor: not-allowed` |

Focus states use `hsl(245 82% 70%)` (brand primary) against white backgrounds, achieving a contrast ratio of approximately 3.5:1 — meeting the 3:1 minimum (Requirement 15.7).

### Breakpoints (Mobile-First)

| Name | Range | Layout |
|---|---|---|
| Base (mobile) | 0–767px | Single column, BottomNav visible |
| Tablet | 768–1023px | Two columns, BottomNav hidden |
| Desktop | 1024px+ | Multi-column with sidebar, Navbar visible |

Applied via Tailwind responsive prefixes: `sm:` (640px), `md:` (768px), `lg:` (1024px), `xl:` (1280px).

### Trust Branding Rule (Requirement 15.10)

Every page entry point SHALL display:
- MindGuard logo (in Navbar or page header)
- At least one Trust_Indicator (verified doctor count, DPDP badge, or privacy tagline)
- Privacy-first tagline on auth pages: "Your sessions are confidential" or equivalent

### Mermaid: Page Flow Diagram

```mermaid
flowchart TD
    A[Landing /] --> B[User Login /login]
    A --> C[User Signup /onboarding]
    A --> D[Doctor Login /doctor-login]
    A --> E[Doctor Register /doctors/register]
    B --> F[User Dashboard /dashboard]
    C --> F
    D --> G[Doctor Dashboard /doctor-dashboard]
    E --> H[Verification Status]
    F --> I[AI Chat /chat]
    F --> J[Doctor Listing /doctors]
    F --> K[Reports /progress]
    F --> L[Settings /settings]
    F --> M[Forum /forum]
    J --> N[Doctor Profile /doctors/:id]
    N --> O[Booking Flow /doctors/:id/book]
    O --> P[Confirmation]
    P --> F
```

### Mermaid: Component Hierarchy (Shared)

```mermaid
graph TD
    RootLayout --> LanguageProvider
    LanguageProvider --> ThemeProvider
    ThemeProvider --> SocketProvider
    SocketProvider --> Navbar
    SocketProvider --> BottomNav
    SocketProvider --> PageContent
    PageContent --> AuthGuard
    AuthGuard --> PageContainer
    PageContainer --> PageSpecificComponents
```
