# Requirements Document

## Introduction

This document defines the product redesign architecture requirements for MindGuard AI / MindGuard Care — a mental health platform serving patients, doctors, and administrators. The redesign covers the complete page-by-page UX and visual architecture layer, built on top of the completed production architecture, performance blueprint, and security & scale blueprint. No backend logic, auth implementation, deployment architecture, or code is included here. This is a product design and information architecture specification only.

The redesign spans 15 areas: landing page, user login, user signup, doctor login/signup, onboarding, user dashboard, AI chat, doctor listing, doctor profile, booking flow, reports/progress, profile/settings/privacy center, community/forum, doctor dashboard, and the visual design system.

---

## Glossary

- **MindGuard_Platform**: The full MindGuard AI / MindGuard Care web and mobile application
- **Patient**: An authenticated user seeking mental health support via the platform
- **Doctor**: A verified mental health professional listed on the platform
- **Admin**: A platform operator with moderation and verification responsibilities
- **Visitor**: An unauthenticated user browsing the platform
- **Onboarding_Flow**: The multi-step intake sequence a new Patient completes after signup
- **AI_Chat**: The Gemini-powered conversational mental wellness assistant
- **Booking_Flow**: The multi-step process by which a Patient selects, schedules, and pays for a Doctor session
- **Trust_Indicator**: A visual element (badge, credential, review count, verification mark) that communicates safety and credibility
- **Crisis_Support_Panel**: The persistent UI element surfacing emergency helpline numbers and crisis resources
- **Design_System**: The shared set of spacing, typography, color, component, and interaction rules applied consistently across all pages
- **CTA**: Call-to-action — a button or link prompting a specific user action
- **Stepper**: A multi-step progress indicator showing the current step and total steps in a sequential flow
- **Information_Hierarchy**: The visual ordering of content by importance, guiding the user's eye from most to least critical
- **Composer**: The message input area in the AI chat interface
- **Bottom_Nav**: The mobile navigation bar fixed at the bottom of the screen
- **Privacy_Center**: The dedicated settings section where a Patient manages consent, data, and privacy preferences
- **Moderation_Queue**: The admin-facing list of flagged forum posts awaiting review
- **Availability_Manager**: The Doctor-facing UI for setting and editing session availability slots
- **Earnings_Panel**: The Doctor-facing UI showing session revenue, payout status, and transaction history

---

## Requirements

### Requirement 1: Landing Page Redesign

**User Story:** As a Visitor, I want to immediately understand what MindGuard offers and feel confident it is safe and credible, so that I take action to sign up or learn more.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL present a hero section as the first visible element on the landing page, containing a headline, a supporting subheadline, and a primary CTA above the fold on both mobile and desktop viewports.
2. WHEN a Visitor lands on the page, THE MindGuard_Platform SHALL display Trust_Indicators — including a count of verified doctors, a count of patients helped, and at least one third-party credibility signal — within the first two scrollable sections.
3. THE MindGuard_Platform SHALL structure the landing page information hierarchy in the following order: hero section, trust bar, core value propositions (AI support, verified doctors, privacy-first), how-it-works steps, social proof (testimonials or ratings), pricing/plan teaser, and footer CTA.
4. THE MindGuard_Platform SHALL provide two distinct CTAs on the landing page: one targeting Patients ("Get Started" or equivalent) and one targeting Doctors ("Join as a Doctor" or equivalent), visually differentiated by color or style.
5. WHEN a Visitor views the landing page on a mobile viewport (width ≤ 768px), THE MindGuard_Platform SHALL render all sections in a single-column layout with touch-friendly tap targets of at least 44×44px.
6. THE MindGuard_Platform SHALL include a "For Institutions" or "For Organizations" section or navigation link on the landing page to address the institutional buyer persona.
7. IF a Visitor scrolls past the hero section, THEN THE MindGuard_Platform SHALL display a sticky navigation bar containing the logo, primary navigation links, and a sign-up CTA.
8. THE MindGuard_Platform SHALL display a privacy-first trust message (e.g., "Your data is private and never shared") in a visually prominent position within the hero or trust bar section.

---

### Requirement 2: User Login Page Redesign

**User Story:** As a Patient, I want to log in quickly and feel reassured that my mental health data is protected, so that I can access my dashboard without friction or anxiety.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL present the user login form with email/phone and password fields, a primary login CTA, and a "Forgot password" link as the primary content of the login page.
2. THE MindGuard_Platform SHALL offer Google Sign-In as an alternative login option, displayed as a visually distinct secondary action below the primary login form.
3. WHEN a Patient submits invalid credentials, THE MindGuard_Platform SHALL display an inline error message adjacent to the relevant field within 300ms of the failed response, without clearing the email/phone field value.
4. WHEN a Patient submits the login form, THE MindGuard_Platform SHALL display a loading state on the CTA button for the duration of the authentication request.
5. THE MindGuard_Platform SHALL display a trust message (e.g., "Your sessions are confidential") in a non-intrusive position on the login page to reinforce safety.
6. THE MindGuard_Platform SHALL provide a visible link to the user signup page from the login page.
7. IF a Patient has 2FA enabled, THEN THE MindGuard_Platform SHALL transition to a 2FA verification step on the same page after successful credential validation, without a full page reload.
8. WHEN a Patient views the login page on a mobile viewport, THE MindGuard_Platform SHALL render the form in a centered card layout occupying at least 90% of the viewport width.

---

### Requirement 3: User Signup Page Redesign

**User Story:** As a new Patient, I want to create an account with minimal friction and understand how my data will be used, so that I can start using MindGuard without hesitation.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL offer three signup paths on the user signup page: Google OAuth, phone number with OTP, and email with password — each presented as a clearly labeled option.
2. WHEN a Patient selects the email signup path, THE MindGuard_Platform SHALL collect only name, email, and password in the initial signup step, deferring all other profile data to the Onboarding_Flow.
3. THE MindGuard_Platform SHALL display a password strength indicator that updates in real time as the Patient types, showing at minimum three strength levels (weak, moderate, strong).
4. THE MindGuard_Platform SHALL display a concise privacy message (e.g., "We never sell your data. Your mental health information is encrypted and private.") on the signup page before the Patient submits the form.
5. WHEN a Patient submits the signup form with an already-registered email, THE MindGuard_Platform SHALL display an inline error message and provide a direct link to the login page.
6. THE MindGuard_Platform SHALL require explicit checkbox consent for the Terms of Service and Privacy Policy before enabling the signup CTA, with links to both documents.
7. WHEN a Patient completes signup, THE MindGuard_Platform SHALL redirect to the Onboarding_Flow without requiring a separate login step.
8. WHEN a Patient views the signup page on a mobile viewport, THE MindGuard_Platform SHALL render the signup options in a stacked vertical layout with sufficient spacing between options to prevent accidental taps.

---

### Requirement 4: Doctor Login and Signup Redesign

**User Story:** As a Doctor, I want a login and registration experience that reflects the professional nature of the platform and clearly communicates the verification process, so that I trust MindGuard as a legitimate partner.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL present the doctor login page as a visually distinct experience from the patient login page, using role-specific messaging (e.g., "Welcome back, Doctor") and a professional visual tone.
2. THE MindGuard_Platform SHALL structure the doctor registration page as a multi-step form with a visible Stepper, separating personal information, professional credentials, and document upload into distinct steps.
3. WHEN a Doctor begins registration, THE MindGuard_Platform SHALL display a clear explanation of the three-layer verification process (identity, credentials, platform approval) and the expected review timeline (within 48 hours).
4. THE MindGuard_Platform SHALL display inline validation on all credential fields (registration number, degree, institution) as the Doctor types, indicating accepted formats.
5. WHEN a Doctor uploads a document, THE MindGuard_Platform SHALL display a file name confirmation and a success indicator within the upload area, without navigating away from the current step.
6. THE MindGuard_Platform SHALL display a "Verification in Progress" status page after a Doctor completes registration, summarizing submitted information and next steps.
7. IF a Doctor's registration is incomplete (session interrupted), THEN THE MindGuard_Platform SHALL restore the Doctor's progress to the last completed step when they return to the registration flow.
8. THE MindGuard_Platform SHALL display Trust_Indicators on the doctor signup page (e.g., number of verified doctors on the platform, average earnings, patient satisfaction score) to build confidence in joining.

---

### Requirement 5: Onboarding Flow Redesign

**User Story:** As a new Patient, I want a guided onboarding experience that feels supportive and respects my privacy, so that I can set up my profile and understand the platform without feeling overwhelmed.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL implement the Onboarding_Flow as a Stepper-based sequence with a visible progress bar showing the current step number and total step count at all times.
2. THE MindGuard_Platform SHALL structure the Onboarding_Flow into the following screens in order: welcome/intent selection, mental health goals, current challenges, preferred support type (AI, Doctor, or both), basic demographics (age range, gender — optional), and notification preferences.
3. WHEN a Patient completes each onboarding step, THE MindGuard_Platform SHALL save the step's data before advancing, so that progress is not lost if the session is interrupted.
4. THE MindGuard_Platform SHALL allow a Patient to skip any optional onboarding step using a clearly labeled "Skip" action, without blocking progression.
5. WHEN a Patient returns to the platform after an incomplete Onboarding_Flow, THE MindGuard_Platform SHALL resume from the last incomplete step rather than restarting from the beginning.
6. THE MindGuard_Platform SHALL display a brief privacy reassurance message on the first onboarding screen, explaining that responses are used only to personalize the experience and are never shared without consent.
7. WHEN a Patient views the Onboarding_Flow on a mobile viewport, THE MindGuard_Platform SHALL render each step as a full-screen card with a single primary action per screen to minimize cognitive load.
8. THE MindGuard_Platform SHALL display a completion celebration screen at the end of the Onboarding_Flow, summarizing the Patient's stated goals and presenting the first recommended action (e.g., "Start a chat with your AI companion" or "Browse verified doctors").

---

### Requirement 6: User Dashboard Redesign

**User Story:** As a Patient, I want my dashboard to show me the most important information about my mental health journey and guide me toward my next action, so that I stay engaged and make progress.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL structure the dashboard Information_Hierarchy in the following priority order: greeting with wellness score, next scheduled session (if any), quick action shortcuts, mood trend summary, AI insights, recent journal entries, and recommended next steps.
2. THE MindGuard_Platform SHALL display an action center with at least three quick-access shortcuts (e.g., "Chat with AI", "Log Mood", "Find a Doctor") as the primary interactive element below the greeting.
3. WHEN a Patient has an upcoming session within 24 hours, THE MindGuard_Platform SHALL display a session reminder card at the top of the dashboard with the Doctor's name, session time, and a "Join Session" CTA.
4. THE MindGuard_Platform SHALL display a wellness overview section showing the Patient's current wellness score, a 7-day mood trend sparkline, and the last assessment result.
5. WHEN a Patient has no upcoming sessions, THE MindGuard_Platform SHALL display a contextual recommendation card suggesting either an AI chat or a Doctor booking based on the Patient's onboarding preferences.
6. THE MindGuard_Platform SHALL display the Patient's most recent session summary and progress report as a card in the dashboard, with a link to the full Reports page.
7. WHEN a Patient views the dashboard on a mobile viewport, THE MindGuard_Platform SHALL render all cards in a single-column scrollable layout with the Bottom_Nav fixed at the bottom of the screen.
8. THE MindGuard_Platform SHALL display a streak or engagement indicator (e.g., "5-day check-in streak") to reinforce consistent platform engagement.

---

### Requirement 7: AI Chat Page Redesign

**User Story:** As a Patient, I want an AI chat experience that feels safe, modern, and responsive, so that I can express myself freely and receive meaningful support.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL structure the AI chat page with a fixed header (showing session context and settings), a scrollable message area, and a fixed Composer at the bottom of the viewport.
2. THE MindGuard_Platform SHALL render AI responses as they stream token-by-token, displaying a typing indicator from the moment the Patient sends a message until the first token arrives.
3. THE MindGuard_Platform SHALL display the Crisis_Support_Panel as a persistently accessible element (e.g., a collapsible panel or a clearly visible icon) on the chat page, surfacing iCall (9152987821) and AASRA (9820466627) helpline numbers.
4. WHEN a Patient's message triggers crisis detection, THE MindGuard_Platform SHALL immediately display the Crisis_Support_Panel in an expanded state with crisis resources, before or alongside the AI response.
5. THE MindGuard_Platform SHALL provide a voice input option in the Composer, allowing the Patient to dictate messages, with a clear visual indicator of the recording state.
6. THE MindGuard_Platform SHALL display a session context indicator in the chat header showing the current session's topic or mood tag (if available) and a button to start a new session.
7. WHEN a Patient views the chat page on a mobile viewport, THE MindGuard_Platform SHALL ensure the Composer remains visible and accessible above the device keyboard when the keyboard is open.
8. THE MindGuard_Platform SHALL display a support panel or sidebar (collapsible on mobile) offering quick access to: mood log, journal, crisis resources, and session history.
9. IF the AI service is unavailable, THEN THE MindGuard_Platform SHALL display a clear error state in the chat area with a retry option and a suggestion to contact a Doctor or use crisis resources.

---

### Requirement 8: Doctor Listing Page Redesign

**User Story:** As a Patient, I want to browse and filter verified doctors in a way that helps me find the right match quickly and confidently, so that I feel comfortable booking a session.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL display a search and filter panel on the doctor listing page with filters for: specialization/category, language, session fee range, availability (day/time), and session format (video, chat).
2. WHEN a Patient changes a filter value, THE MindGuard_Platform SHALL update the doctor listing results within 300ms using debounced API calls, without a full page reload.
3. THE MindGuard_Platform SHALL structure each doctor listing card with the following Information_Hierarchy: profile photo, name, specialization, verified badge (if applicable), rating and review count, languages, session fee, and a "View Profile" CTA.
4. THE MindGuard_Platform SHALL display an AI-recommended section at the top of the listing (when assessment data is available) showing up to 3 doctors matched to the Patient's profile, visually distinguished from the general listing.
5. WHEN a Patient views the listing on a mobile viewport, THE MindGuard_Platform SHALL render doctor cards in a single-column list layout with the filter panel accessible via a "Filter" button that opens a bottom sheet.
6. THE MindGuard_Platform SHALL display a Trust_Indicator on each doctor card showing the verification status (verified badge) and the number of completed sessions.
7. WHEN the doctor listing returns zero results for the applied filters, THE MindGuard_Platform SHALL display an empty state with a suggestion to broaden filters and a CTA to chat with the AI instead.
8. THE MindGuard_Platform SHALL support pagination or infinite scroll on the doctor listing, loading additional results without replacing the existing list.

---

### Requirement 9: Doctor Profile Page Redesign

**User Story:** As a Patient, I want to view a Doctor's full profile and feel confident in their credentials and approach, so that I can make an informed booking decision.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL structure the doctor profile page with a trust-first Information_Hierarchy: profile photo, name, verified badge, specialization, rating summary, then credentials, experience, approach, languages, fees, and availability.
2. THE MindGuard_Platform SHALL display the Doctor's credentials section with degree, institution, registration number, and years of experience in a visually structured format (not a plain text block).
3. THE MindGuard_Platform SHALL display the Doctor's session fees for all available durations (30-minute, 60-minute) with a clear breakdown of what is included.
4. THE MindGuard_Platform SHALL display a real-time availability preview on the profile page showing the next 3 available slots, with a "Book Now" CTA that initiates the Booking_Flow.
5. THE MindGuard_Platform SHALL display patient reviews and ratings on the doctor profile page, showing the aggregate rating, total review count, and the 3 most recent reviews.
6. WHEN a Patient views the doctor profile on a mobile viewport, THE MindGuard_Platform SHALL render a sticky "Book Now" CTA bar at the bottom of the screen, visible at all scroll positions.
7. THE MindGuard_Platform SHALL display a "About My Approach" section on the doctor profile where the Doctor's therapeutic style and methodology are described in plain language.
8. IF a Doctor is not currently accepting new patients, THEN THE MindGuard_Platform SHALL display a clear "Not accepting new patients" indicator and offer an option to join a waitlist or browse similar doctors.

---

### Requirement 10: Booking Flow Redesign

**User Story:** As a Patient, I want to book a session with a Doctor through a clear, step-by-step process that gives me confidence at every stage, so that I complete the booking without confusion or drop-off.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL implement the Booking_Flow as a multi-step Stepper with the following steps in order: select date and time slot, select session duration and format, review booking summary, payment, and confirmation.
2. THE MindGuard_Platform SHALL display a persistent booking summary panel (sidebar on desktop, collapsible on mobile) showing the selected Doctor, date, time, duration, and total fee throughout all steps of the Booking_Flow.
3. WHEN a Patient selects a time slot, THE MindGuard_Platform SHALL visually distinguish available, selected, and unavailable slots using distinct colors or icons.
4. THE MindGuard_Platform SHALL display the payment step with a clear fee breakdown (session fee, platform fee if any, taxes) before the Patient initiates payment.
5. WHEN a payment is successfully completed, THE MindGuard_Platform SHALL display a confirmation page with the booking details, session join instructions, a calendar add option, and a link to the Patient's bookings list.
6. THE MindGuard_Platform SHALL display an invoice or receipt accessible from the confirmation page and from the booking detail page, showing all transaction details.
7. IF a selected time slot becomes unavailable during the Booking_Flow (concurrent booking), THEN THE MindGuard_Platform SHALL notify the Patient with an inline message and prompt them to select a different slot without losing other booking selections.
8. WHEN a Patient views the Booking_Flow on a mobile viewport, THE MindGuard_Platform SHALL render each step as a full-screen view with a clear "Next" CTA and a "Back" navigation option.

---

### Requirement 11: Reports and Progress Page Redesign

**User Story:** As a Patient, I want to see a clear visual summary of my mental health progress over time, so that I can understand my journey and feel motivated to continue.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL structure the reports page with the following sections in order: overall wellness score trend, mood timeline chart, assessment history (PHQ-9, GAD-7), session summaries, journal activity, and recommended next actions.
2. THE MindGuard_Platform SHALL display the mood timeline as an interactive chart showing mood entries over a selectable time range (7 days, 30 days, 90 days), with data points labeled by date.
3. THE MindGuard_Platform SHALL display each session summary as a card showing the Doctor's name, session date, duration, and a brief AI-generated summary, with a link to the full session notes.
4. WHEN a Patient has completed at least one assessment, THE MindGuard_Platform SHALL display the assessment score history as a trend line, with score labels and a plain-language interpretation of each score level.
5. THE MindGuard_Platform SHALL display a "Next Recommended Action" section at the top of the reports page, surfacing one prioritized action (e.g., "Schedule your next session", "Complete your weekly check-in") based on the Patient's recent activity.
6. THE MindGuard_Platform SHALL provide a "Download Report" CTA that generates and downloads a PDF summary of the Patient's progress for a selected time range.
7. WHEN a Patient views the reports page on a mobile viewport, THE MindGuard_Platform SHALL render charts in a horizontally scrollable container to preserve readability without truncating data.
8. THE MindGuard_Platform SHALL display an emotional journey timeline showing significant events (first session, milestone assessments, mood peaks and troughs) as a visual narrative.

---

### Requirement 12: Profile, Settings, and Privacy Center Redesign

**User Story:** As a Patient, I want a single, organized place to manage my account, privacy preferences, and security settings, so that I feel in control of my data and experience.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL structure the settings area as a tabbed or sectioned account center with the following top-level sections: Profile, Privacy & Consent, Security, Notifications, and Subscription.
2. THE MindGuard_Platform SHALL implement a dedicated Privacy_Center section where a Patient can view and toggle each consent setting individually: AI analysis opt-in, transcript storage, WhatsApp notifications, report sharing, and trusted contact features.
3. WHEN a Patient changes a consent setting, THE MindGuard_Platform SHALL display a confirmation of the change and log the update, with the new state reflected immediately in the UI without a page reload.
4. THE MindGuard_Platform SHALL display the Security section with options for: change password, enable/disable 2FA, view active sessions, and a "Log out of all devices" action.
5. THE MindGuard_Platform SHALL display a "Download My Data" option in the Privacy_Center, allowing a Patient to request an export of all their personal data.
6. THE MindGuard_Platform SHALL display a "Delete My Account" option in the Privacy_Center, with a multi-step confirmation flow that clearly explains what data will be deleted and what will be anonymized.
7. WHEN a Patient views the settings on a mobile viewport, THE MindGuard_Platform SHALL render the section navigation as a vertically stacked list with clear section labels and chevron indicators.
8. THE MindGuard_Platform SHALL display the Notification Preferences section with granular toggles for each notification type (session reminders, mood check-ins, weekly reports, promotional messages), with push, email, and WhatsApp channels configurable independently.

---

### Requirement 13: Community and Forum Redesign

**User Story:** As a Patient, I want to participate in a supportive community forum that feels safe and moderated, so that I can share experiences and find peer support without fear of harm.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL structure the forum feed with a post composer at the top, followed by a chronological or trending feed of posts, with category/topic filter tabs.
2. THE MindGuard_Platform SHALL implement the post composer as an inline expandable input that reveals formatting options (text, topic tag selection) when focused, without navigating to a separate page.
3. WHEN a Patient submits a post, THE MindGuard_Platform SHALL display the post in the feed immediately (optimistic UI) with a pending indicator, and update to confirmed state once the server responds.
4. THE MindGuard_Platform SHALL display each forum post card with: author display name (anonymized option), topic tag, post content (truncated with "Read more" for long posts), reaction count, comment count, and a report action.
5. THE MindGuard_Platform SHALL display a comment/reply thread as an inline expandable section below each post, with a reply Composer that supports nested replies up to one level deep.
6. WHEN a post is flagged by the moderation system or receives 3+ user reports, THE MindGuard_Platform SHALL replace the post content with a "This post is under review" placeholder visible to all users except admins.
7. THE MindGuard_Platform SHALL display a safety banner at the top of the forum page with a link to crisis resources and a reminder of community guidelines.
8. WHEN a Patient views the forum on a mobile viewport, THE MindGuard_Platform SHALL render the post composer as a floating action button that opens a bottom sheet composer on tap.
9. THE MindGuard_Platform SHALL display a moderation visibility indicator on posts (e.g., a "Reviewed by moderator" badge) to build trust in the safety of the community space.

---

### Requirement 14: Doctor Dashboard Redesign

**User Story:** As a Doctor, I want a dashboard that gives me a clear operational view of my upcoming sessions, patient summaries, and earnings, so that I can manage my practice efficiently.

#### Acceptance Criteria

1. THE MindGuard_Platform SHALL structure the doctor dashboard with the following Information_Hierarchy: today's session schedule, upcoming sessions list, patient summary cards, availability management shortcut, and earnings overview.
2. THE MindGuard_Platform SHALL display today's sessions as a timeline view showing session start times, Patient names (display names), session format, and a "Join Session" CTA for sessions within 15 minutes of start time.
3. WHEN a Doctor has no sessions scheduled for the current day, THE MindGuard_Platform SHALL display an empty state with a shortcut to the Availability_Manager to add available slots.
4. THE MindGuard_Platform SHALL display a patient summary section showing the Doctor's active patients with their last session date, next session date, and a link to the intake form and session notes for each patient.
5. THE MindGuard_Platform SHALL display the Earnings_Panel showing: total earnings for the current month, pending payout amount, last payout date, and a link to the full earnings history.
6. THE MindGuard_Platform SHALL display the Doctor's verification status prominently on the dashboard, with a clear indicator of which verification layers are complete and which are pending.
7. WHEN a Doctor views the dashboard on a mobile viewport, THE MindGuard_Platform SHALL render the session timeline and patient list as scrollable cards with the Bottom_Nav fixed at the bottom.
8. THE MindGuard_Platform SHALL display a notification center on the doctor dashboard surfacing: new booking requests, session reminders, patient messages, and verification status updates.

---

### Requirement 15: Visual Design System Recommendations

**User Story:** As a product team member, I want a consistent visual design system applied across all MindGuard pages, so that the platform feels cohesive, trustworthy, and professional.

#### Acceptance Criteria

1. THE Design_System SHALL define a spacing scale based on an 8px base unit, with standard values of 4px, 8px, 12px, 16px, 24px, 32px, 48px, and 64px applied consistently across all components and layouts.
2. THE Design_System SHALL define a typography scale with a maximum of four text sizes for body content (12px, 14px, 16px, 18px) and three heading sizes (20px, 24px, 32px), using a single sans-serif typeface for all UI text.
3. THE Design_System SHALL define a card pattern with consistent border-radius (12px for standard cards, 16px for modal/sheet surfaces), a subtle box-shadow for elevation, and a white or near-white background to ensure content legibility.
4. THE Design_System SHALL define a color system with: a primary brand color (calm blue or teal), a secondary accent color, a semantic success color (green), a semantic warning color (amber), a semantic error color (red), and a neutral gray scale of at least 6 steps.
5. THE Design_System SHALL define a trust-focused color usage rule: the primary brand color SHALL be used for primary CTAs, verified badges, and Trust_Indicators; the error color SHALL be reserved exclusively for error states and crisis alerts.
6. THE Design_System SHALL define shadow and elevation levels: level 0 (no shadow, flat), level 1 (subtle, for cards), level 2 (medium, for dropdowns and popovers), and level 3 (strong, for modals and bottom sheets).
7. THE Design_System SHALL define consistency rules for interactive states: all interactive elements SHALL have distinct hover, focus, active, and disabled states, with focus states meeting a minimum 3:1 contrast ratio against the background.
8. WHEN a new page or component is designed, THE Design_System SHALL serve as the single source of truth for spacing, typography, color, and component patterns, with deviations requiring explicit justification.
9. THE Design_System SHALL define mobile-first breakpoints: base (0–767px, single column), tablet (768–1023px, two column), and desktop (1024px+, multi-column with sidebar), applied consistently across all page layouts.
10. THE Design_System SHALL define a trust branding rule: all pages SHALL display the MindGuard logo, a privacy-first tagline, and at least one Trust_Indicator in the header or hero area to reinforce platform credibility at every entry point.
