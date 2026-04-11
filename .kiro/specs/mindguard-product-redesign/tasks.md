# Implementation Plan: MindGuard Product Redesign

## Overview

Implement the full MindGuard AI / MindGuard Care product redesign across 15 areas on the existing Next.js 14 frontend. Work is sequenced: design system tokens first, then shared components, then page-by-page implementation, with property-based tests woven in close to the relevant implementation.

All work is confined to the frontend layer. No backend API changes are required.

## Tasks

- [ ] 1. Extend design system tokens and globals
  - Update `frontend/app/globals.css` to formalize spacing scale (4px–64px, 8px base), typography scale (12/14/16/18/20/24/32px), shadow/elevation levels (0–3 + brand), and card border-radius tokens (12px standard, 16px modal/sheet)
  - Verify color tokens (`--brand-500`, `--brand-600`, `primary`, `accent`, semantic colors) are defined and match design spec
  - Add trust-focused color usage comments per Requirement 15.5
  - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

- [ ] 2. Implement shared layout and common components
  - [ ] 2.1 Update `Navbar` (`components/layout/Navbar.tsx`)
    - Unauthenticated state: logo + "Find Therapist", "Pricing", "For Orgs", "For Doctors", "Sign In", "Get Started" CTA
    - Authenticated patient state: primary nav links + "More" dropdown + notifications bell + profile avatar
    - Authenticated doctor state: "Dashboard" + "My Profile" only
    - Mobile: hamburger opens full-screen overlay
    - Sticky with scroll-triggered background blur
    - _Requirements: 1.7, 15.8, 15.10_

  - [ ] 2.2 Update `BottomNav` (`components/layout/BottomNav.tsx`)
    - Patient nav: Home, Chat, Journal, Sessions, More (bottom sheet)
    - Doctor nav: Dashboard, Sessions, Patients, Messages, Profile
    - "More" bottom sheet: 4-column grid of secondary destinations
    - Hide on public/auth routes; minimum 44×44px touch targets
    - _Requirements: 1.5, 6.7, 14.7, 15.7_

  - [ ] 2.3 Create `TrustBar` (`components/common/TrustBar.tsx`)
    - Props: `variant: 'landing' | 'compact'`, optional `items` array
    - Default items: verified doctor count, patients helped, DPDP badge, RCI/MCI registered
    - _Requirements: 1.2, 1.8, 15.10_

  - [ ] 2.4 Create `Stepper` (`components/common/Stepper.tsx`)
    - Props: `steps: string[]`, `currentStep: number`, `variant?: 'bar' | 'dots' | 'numbered'`
    - Used in onboarding, doctor registration, booking flow
    - _Requirements: 4.2, 5.1, 10.1_

  - [ ] 2.5 Create `CrisisBanner` (`components/common/CrisisBanner.tsx`)
    - Props: `variant: 'inline' | 'expanded' | 'floating'`, optional `onDismiss`
    - Displays iCall (9152987821) and AASRA (9820466627)
    - Expanded variant triggered by crisis detection
    - _Requirements: 7.3, 7.4_

  - [ ] 2.6 Create `EmptyState` (`components/common/EmptyState.tsx`)
    - Props: `emoji`, `title`, `description`, optional `action: { label, href }`
    - _Requirements: 8.7, 14.3_

  - [ ] 2.7 Create `PrivacyMessage` (`components/common/PrivacyMessage.tsx`)
    - Variants: `hero`, `form`, `compact`
    - _Requirements: 1.8, 2.5, 3.4, 5.6_

- [ ] 3. Checkpoint — Ensure shared components render correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Redesign Landing Page (`app/page.tsx`)
  - [ ] 4.1 Restructure `app/page.tsx` with correct section order
    - Hero → TrustBar → ValuePropsSection → HowItWorksSection → SocialProofSection → PricingTeaserSection → FooterCTASection → Footer
    - Transparent Navbar on load, opaque on scroll
    - Dual CTAs: "Get Started" (patient) + "Join as a Doctor" (doctor), visually differentiated
    - PrivacyMessage variant="hero" in hero section
    - "For Institutions" nav link present
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.6, 1.8_

  - [ ] 4.2 Update `HeroSection` (`components/landing/HeroSection.tsx`)
    - Headline, subheadline, dual CTAs, privacy tagline above the fold on mobile and desktop
    - Single-column layout on mobile (≤768px)
    - _Requirements: 1.1, 1.5_

  - [ ]* 4.3 Write unit tests for landing page section order and CTA presence
    - Verify section order in DOM
    - Verify both patient and doctor CTAs are rendered
    - Verify TrustBar and PrivacyMessage are present
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 5. Redesign User Login Page (`app/login/page.tsx`)
  - [ ] 5.1 Implement split-panel layout and form
    - Desktop: brand panel (left) + form panel (right)
    - Mobile: centered card ≥90% viewport width
    - Fields: email/phone, password (show/hide toggle)
    - GoogleSignInButton, ForgotPasswordLink, SignupLink
    - PrivacyMessage variant="compact"
    - Loading state on CTA during request
    - Inline error message on failed auth (preserve email field value)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.8_

  - [ ] 5.2 Implement 2FA same-page transition
    - After successful credential validation with 2FA enabled, slide/fade to OTP input without page reload
    - _Requirements: 2.7_

  - [ ]* 5.3 Write unit tests for login form
    - Test inline error display on invalid credentials (email field preserved)
    - Test loading state on submit
    - Test 2FA step transition
    - _Requirements: 2.3, 2.4, 2.7_

- [ ] 6. Redesign User Signup / Onboarding (`app/onboarding/page.tsx`)
  - [ ] 6.1 Implement Phase A — Account Creation (Steps 1–3)
    - Step 1: Avatar selection + gender
    - Step 2: Display name, email, phone, age group
    - Step 3: Password + consent checkbox (ToS + Privacy Policy links)
    - Password strength indicator (real-time, ≥3 levels: weak/moderate/strong)
    - Stepper progress bar visible throughout
    - _Requirements: 3.1, 3.2, 3.3, 3.6, 5.1_

  - [ ] 6.2 Implement Phase B — Mental Health Onboarding (Steps 4–8)
    - Step 4: Welcome + intent selection (AI / Doctor / Both)
    - Step 5: Mental health goals (multi-select)
    - Step 6: Current challenges (multi-select)
    - Step 7: Preferred support type confirmation
    - Step 8: Notification preferences + completion celebration screen
    - PrivacyMessage on first onboarding screen
    - "Skip for now" on optional steps
    - _Requirements: 5.2, 5.4, 5.6, 5.8_

  - [ ] 6.3 Implement step data persistence and resume
    - Save each step's data to localStorage key `onboarding_progress` before advancing
    - On return, resume from last incomplete step
    - Redirect to dashboard after completion without separate login
    - _Requirements: 3.7, 5.3, 5.5_

  - [ ]* 6.4 Write property test for onboarding step data round-trip
    - **Property 3: Onboarding step data round-trip**
    - **Validates: Requirements 5.3**
    - Generate random onboarding step data objects; save to localStorage; read back; assert deep equality

  - [ ]* 6.5 Write unit tests for onboarding flow
    - Test step progression and skip behavior
    - Test resume from last incomplete step
    - Test completion redirect
    - _Requirements: 5.3, 5.4, 5.5, 5.8_

- [ ] 7. Redesign Doctor Login and Registration
  - [ ] 7.1 Update Doctor Login (`app/doctor-login/page.tsx`)
    - Same split-panel layout as user login
    - Role-specific heading: "Welcome back, Doctor"
    - Professional visual tone (typography weight)
    - Link to doctor registration
    - _Requirements: 4.1_

  - [ ] 7.2 Implement Doctor Registration multi-step form (`app/doctors/register/page.tsx`)
    - Step 1: Personal info (name, email, phone, password)
    - Step 2: Professional credentials (category, degree, institution, registration number, years) with inline format validation
    - Step 3: Document upload (degree cert, registration cert, govt ID) with file name confirmation + success indicator per upload
    - Step 4: Verification Status page (summary + "Under Review" + 48h timeline + next steps)
    - Stepper visible throughout; progress saved to localStorage; restore on return
    - Trust indicators on signup page (doctor count, avg earnings, patient satisfaction)
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

  - [ ]* 7.3 Write unit tests for doctor registration
    - Test inline validation on credential fields
    - Test file upload confirmation indicator
    - Test progress restoration on return
    - _Requirements: 4.4, 4.5, 4.7_

- [ ] 8. Checkpoint — Ensure all auth and onboarding tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Redesign User Dashboard (`app/dashboard/page.tsx`)
  - [ ] 9.1 Implement dashboard information hierarchy and layout
    - Desktop: 3-column grid (2fr + 1fr); mobile: single-column
    - Left column order: greeting + wellness score → session reminder (if within 24h) → action center (≥3 shortcuts) → wellness overview (score bar + 7-day sparkline + last assessment) → AI insights → recent journal entries → recommended next steps
    - Right column (desktop): upcoming session, mood log, my therapist, care path widget, active program, quick support, badges, daily tip, upgrade prompt
    - Streak/engagement indicator in header row
    - _Requirements: 6.1, 6.2, 6.4, 6.8_

  - [ ] 9.2 Implement session reminder card and contextual recommendation
    - Session reminder card at top when session within 24h (doctor name, time, "Join Session" CTA)
    - Contextual recommendation card when no upcoming session (AI chat or doctor booking based on onboarding prefs)
    - _Requirements: 6.3, 6.5_

  - [ ]* 9.3 Write unit tests for dashboard
    - Test session reminder card appears when session within 24h
    - Test contextual recommendation card appears when no upcoming session
    - Test single-column layout on mobile viewport
    - _Requirements: 6.3, 6.5, 6.7_

- [ ] 10. Redesign AI Chat Page (`app/chat/page.tsx`)
  - [ ] 10.1 Implement chat layout and streaming
    - Fixed header (SessionContextIndicator + NewSessionButton) + scrollable MessageArea + fixed Composer
    - Desktop: chat area (1.3fr) + support panel (0.7fr)
    - AI responses render token-by-token via SSE; typing indicator from send until first token
    - Composer: TextInput + VoiceInputButton + SendButton
    - Mobile: Composer uses `position: sticky` with `bottom: env(safe-area-inset-bottom)`
    - _Requirements: 7.1, 7.2, 7.5, 7.6, 7.7_

  - [ ] 10.2 Integrate CrisisBanner and error state
    - CrisisBanner always accessible (collapsible); expands to full state on crisis detection
    - Error card in message area when AI service unavailable, with retry + crisis resource link
    - Support panel: quick access to mood log, journal, crisis resources, session history
    - _Requirements: 7.3, 7.4, 7.8, 7.9_

  - [ ]* 10.3 Write unit tests for chat page
    - Test CrisisBanner expands on crisis detection
    - Test error state renders with retry button when AI unavailable
    - Test typing indicator shows on message send
    - _Requirements: 7.2, 7.4, 7.9_

- [ ] 11. Redesign Doctor Listing Page (`app/doctors/page.tsx`)
  - [ ] 11.1 Implement filter panel and doctor cards
    - Filter dimensions: specialization/category, language, fee range, availability, session format
    - Debounce filter API calls by 300ms
    - Doctor card hierarchy: photo + verified badge → name + specialization + degree → rating + reviews + experience → tags → languages + modes → fee → "View Profile" + "Book" CTAs
    - Mobile: filter panel behind "Filter" button opening bottom sheet; single-column card list
    - _Requirements: 8.1, 8.2, 8.3, 8.5, 8.6_

  - [ ] 11.2 Implement AI-recommended section, empty state, and pagination
    - AI-recommended section at top (up to 3 matched doctors, visually distinguished) when assessment data in localStorage
    - EmptyState when zero results: "Broaden your filters" + "Chat with AI instead" CTA
    - "Load more" pagination appending results without replacing list
    - _Requirements: 8.4, 8.7, 8.8_

  - [ ]* 11.3 Write unit tests for doctor listing
    - Test filter debounce updates results
    - Test empty state renders with correct CTAs
    - Test "Load more" appends results
    - _Requirements: 8.2, 8.7, 8.8_

- [ ] 12. Redesign Doctor Profile Page (`app/doctors/[id]/page.tsx`)
  - [ ] 12.1 Implement profile layout and information hierarchy
    - Desktop: 2-column (main + sticky booking widget); mobile: single-column + sticky "Book Now" bar at bottom
    - Section order: photo + name + verified badge + specialization + rating → credentials (structured cards with icon/label/value/badge) → "About My Approach" → languages + modes → fees (30/45/60 min) → availability preview (next 3 slots) → patient reviews (aggregate + 3 most recent)
    - _Requirements: 9.1, 9.2, 9.3, 9.5, 9.7_

  - [ ] 12.2 Implement availability preview, mobile sticky CTA, and "not accepting" state
    - Real-time availability preview: next 3 slots with "Book Now" CTA
    - Mobile sticky bottom bar: "Book Session — ₹{fee}"
    - "Not accepting new patients" indicator + waitlist option + "Browse similar doctors" link
    - _Requirements: 9.4, 9.6, 9.8_

  - [ ]* 12.3 Write unit tests for doctor profile
    - Test credentials section renders structured cards
    - Test sticky CTA bar visible on mobile
    - Test "not accepting" state renders waitlist option
    - _Requirements: 9.2, 9.6, 9.8_

- [ ] 13. Checkpoint — Ensure all listing and profile tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Redesign Booking Flow (`app/doctors/[id]/book/page.tsx`)
  - [ ] 14.1 Implement booking steps and persistent summary panel
    - 5-step Stepper: select date/time → select duration/format/reason → review summary → payment → confirmation
    - Desktop sidebar: selected doctor, date, time, duration, total fee throughout all steps
    - Mobile: collapsible summary at top of each step
    - Each step full-screen on mobile with "Next" CTA and "Back" navigation
    - _Requirements: 10.1, 10.2, 10.8_

  - [ ] 14.2 Implement slot states, fee breakdown, and confirmation
    - Slot states: available (white), selected (primary color), unavailable (gray, disabled)
    - Fee breakdown: session fee + platform fee + GST (18%) before payment
    - Confirmation page: booking details + "Add to Google Calendar" + join instructions + bookings list link + invoice link
    - Concurrent booking conflict: inline error prompting re-selection without losing other selections
    - _Requirements: 10.3, 10.4, 10.5, 10.6, 10.7_

  - [ ]* 14.3 Write unit tests for booking flow
    - Test slot visual states (available/selected/unavailable)
    - Test fee breakdown renders before payment
    - Test concurrent booking conflict inline error
    - Test confirmation page content
    - _Requirements: 10.3, 10.4, 10.5, 10.7_

- [ ] 15. Redesign Reports and Progress Page (`app/progress/page.tsx`)
  - [ ] 15.1 Implement reports layout and charts
    - Section order: "Next Recommended Action" card → wellness score trend (line chart) → mood timeline (interactive, 7d/30d/90d range) → assessment history (PHQ-9 + GAD-7 trend lines) → session summaries → journal activity → emotional journey timeline
    - Charts use `recharts`; mobile charts wrapped in `overflow-x-auto`
    - Mood timeline: data points labeled by date, tooltip on click
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.7, 11.8_

  - [ ] 15.2 Implement "Next Recommended Action", assessment history, and Download Report
    - "Next Recommended Action" card at top with one prioritized action
    - Assessment score history as trend line with score labels and plain-language interpretation
    - "Download Report" CTA with loading state → PDF download
    - _Requirements: 11.4, 11.5, 11.6_

  - [ ]* 15.3 Write unit tests for reports page
    - Test section order in DOM
    - Test mood timeline range selector updates chart
    - Test "Download Report" shows loading state
    - _Requirements: 11.1, 11.2, 11.6_

- [ ] 16. Redesign Settings and Privacy Center (`app/settings/page.tsx`)
  - [ ] 16.1 Implement tabbed settings layout and Profile section
    - Desktop: left sidebar tabs; mobile: stacked section list with chevron indicators
    - Top-level sections: Profile, Privacy & Consent, Security, Notifications, Subscription
    - Profile section: display name, avatar, age group, gender
    - _Requirements: 12.1, 12.7_

  - [ ] 16.2 Implement Privacy Center
    - Individual toggles: AI analysis opt-in, transcript storage, WhatsApp notifications, report sharing, trusted contact
    - Each toggle shows current state + last changed timestamp
    - Change confirmation inline, state reflected immediately without page reload
    - "Download My Data" CTA
    - "Delete My Account" with multi-step confirmation flow
    - _Requirements: 12.2, 12.3, 12.5, 12.6_

  - [ ] 16.3 Implement Security and Notifications sections
    - Security: change password form, 2FA setup/disable, active sessions list with "Revoke" per session, "Log out of all devices"
    - Notifications: matrix of notification types × channels (push/email/WhatsApp), each cell independent toggle
    - _Requirements: 12.4, 12.8_

  - [ ]* 16.4 Write property test for consent toggle round-trip
    - **Property 4: Consent toggle round-trip**
    - **Validates: Requirements 12.3**
    - Generate random consent setting keys and boolean values; apply toggle; read displayed state; assert displayed state matches applied value

  - [ ]* 16.5 Write unit tests for settings
    - Test consent toggle state reflects immediately without page reload
    - Test "Delete My Account" multi-step confirmation flow
    - Test notification matrix toggles independently
    - _Requirements: 12.3, 12.6, 12.8_

- [ ] 17. Redesign Community Forum (`app/forum/page.tsx`)
  - [ ] 17.1 Implement forum feed and post composer
    - SafetyBanner at top (crisis resources + community guidelines link)
    - CategoryFilterTabs (sticky)
    - Inline expandable PostComposer (text input + TopicTagSelector + submit)
    - Mobile: FAB opens bottom sheet composer
    - PostCard: author info (anonymized option), topic tag, truncated content + "Read more", reaction bar, comment count, report action
    - Inline expandable CommentThread with ReplyComposer (1 level deep)
    - _Requirements: 13.1, 13.2, 13.4, 13.5, 13.7, 13.8_

  - [ ] 17.2 Implement optimistic UI, moderation placeholder, and moderation badge
    - Post appears in feed immediately with pending indicator on submit
    - On server success: indicator removed; on error: post removed, error toast, composer restored
    - Flagged posts (3+ reports or AI flag): replace content with "This post is under review" placeholder
    - Moderation visibility badge ("Reviewed by moderator") on reviewed posts
    - _Requirements: 13.3, 13.6, 13.9_

  - [ ]* 17.3 Write unit tests for forum
    - Test optimistic UI: post appears immediately with pending indicator
    - Test moderation placeholder replaces content on flagged post
    - Test moderation badge renders on reviewed posts
    - _Requirements: 13.3, 13.6, 13.9_

- [ ] 18. Checkpoint — Ensure all page implementation tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 19. Redesign Doctor Dashboard (`app/doctor-dashboard/page.tsx`)
  - [ ] 19.1 Implement doctor dashboard layout and session timeline
    - Desktop: 2-column (main + sidebar); mobile: single-column scrollable cards + BottomNav
    - Today's session timeline: start times, patient display names, session format, "Join Session" CTA (active within 15 min of start)
    - EmptyState when no sessions today with shortcut to Availability Manager
    - _Requirements: 14.1, 14.2, 14.3, 14.7_

  - [ ] 19.2 Implement patient summary, earnings panel, verification status, and notifications
    - Patient summary: active patients with last/next session date, links to intake form and session notes
    - Earnings panel: total earnings (current month), pending payout, last payout date, link to full earnings history
    - Verification status indicator: which layers complete/pending
    - Notification center: new booking requests, session reminders, patient messages, verification updates
    - _Requirements: 14.4, 14.5, 14.6, 14.8_

  - [ ]* 19.3 Write unit tests for doctor dashboard
    - Test "Join Session" CTA active only within 15 min of start
    - Test empty state renders with Availability Manager shortcut
    - Test earnings panel renders correct fields
    - _Requirements: 14.2, 14.3, 14.5_

- [ ] 20. Property-based tests
  - [ ]* 20.1 Write property test for mobile touch target size
    - **Property 1: Mobile touch target size**
    - **Validates: Requirements 1.5, 15.7**
    - Use fast-check; generate random interactive element configurations; render at 375px viewport width; assert bounding box ≥ 44×44px for all interactive elements; minimum 100 iterations

  - [ ]* 20.2 Write property test for password strength monotonicity
    - **Property 2: Password strength monotonicity**
    - **Validates: Requirements 3.3**
    - Use fast-check; generate random password strings; assert strength score ∈ {0,1,2,3,4}; generate pairs (P1, P2) where P2 = P1 + suffix; assert strength(P2) ≥ strength(P1); minimum 100 iterations

  - [ ]* 20.3 Write property test for focus state contrast ratio
    - **Property 5: Focus state contrast ratio**
    - **Validates: Requirements 15.7**
    - Use fast-check; generate random interactive elements from design system; compute contrast ratio between focus ring color (`hsl(245 82% 70%)`) and background; assert ratio ≥ 3:1; minimum 100 iterations

- [ ] 21. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests use **fast-check** (TypeScript-compatible PBT library), minimum 100 iterations per property
- All redesign work is confined to the frontend layer — no backend changes required
- Existing API client (`lib/api.ts`), auth logic, and context providers are preserved
