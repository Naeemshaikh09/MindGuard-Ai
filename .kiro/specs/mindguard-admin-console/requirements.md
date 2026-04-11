# Requirements Document

## Introduction

This document defines the architecture requirements for the MindGuard Admin and Developer Console — the internal operations layer of the MindGuard AI / MindGuard Care mental health platform. It is built on top of the completed production architecture (Prompt 1), performance blueprint (Prompt 2), security and scale blueprint (Prompt 3), and page redesign architecture (Prompt 4).

This spec covers only the admin and developer console layer. It does not rewrite, duplicate, or modify any prior document. It does not include user-facing redesign, core chat logic, onboarding logic, auth implementation, doctor public profile UI, deployment infrastructure, or testing plans.

The console serves six operator roles across fourteen functional areas: admin roles and permissions, main dashboard overview, doctor verification, user management, booking and session operations, community moderation, AI operations, notifications and communication ops, revenue and finance, system health and developer console, audit and security logs, admin UX recommendations, frontend architecture, and backend API and data model concepts.

---

## Glossary

- **Admin_Console**: The internal web application used by MindGuard operators to manage the platform
- **Super_Admin**: The highest-privilege operator role with unrestricted access to all console sections
- **Verification_Admin**: An operator role scoped to doctor onboarding and credential review
- **Support_Admin**: An operator role scoped to user management and trust and safety actions
- **Moderation_Admin**: An operator role scoped to community forum review and content actions
- **Finance_Admin**: An operator role scoped to revenue, payouts, refunds, and financial audit
- **Developer_Ops**: An operator role scoped to system health, logs, queue status, and developer tooling — non-production environments only unless explicitly granted production read access
- **Verification_Queue**: The ordered list of doctor applications awaiting admin review
- **Moderation_Queue**: The ordered list of flagged forum posts awaiting admin review
- **Audit_Log**: The append-only record of every sensitive admin action, stored in the AuditLog collection
- **Crisis_Flag**: A ChatMessage field set to true when the AI detects crisis-level content in a user message
- **Payout_Ledger**: The per-doctor financial record tracking gross earnings, net earnings, commission, pending payout, and completed payout
- **Session_Summary**: The AI-generated post-session summary stored in the SessionSummary collection
- **System_Health_Panel**: The developer console section showing API health, worker health, database status, queue status, error rates, and uptime
- **Role_Guard**: A frontend component that conditionally renders console sections based on the authenticated operator's role
- **Destructive_Action**: Any admin action that permanently modifies or deletes platform data, including account suspension, post removal, booking cancellation, and payout processing
- **Signed_URL**: A time-limited, authenticated URL generated server-side for accessing private Cloudinary documents
- **Verification_Layer**: One of three sequential verification stages for doctor onboarding — identity, credential, and platform approval
- **SLA**: Service Level Agreement — the target time window within which an admin must complete a review action (e.g., 48-hour doctor verification SLA)

---

## Requirements

### Requirement 1: Admin Roles and Permissions

**User Story:** As a Super_Admin, I want a clearly defined role hierarchy with scoped permissions for each operator type, so that no single admin account has unnecessary access to sensitive areas outside their responsibility.

#### Acceptance Criteria

1. THE Admin_Console SHALL enforce six distinct operator roles: Super_Admin, Verification_Admin, Support_Admin, Moderation_Admin, Finance_Admin, and Developer_Ops, each stored as a value on the User model's role field or a separate AdminRole record.
2. THE Admin_Console SHALL define the following permission scope for Super_Admin: full read and write access to all fourteen console sections, including the ability to create, modify, and deactivate other admin accounts.
3. THE Admin_Console SHALL define the following permission scope for Verification_Admin: read and write access to the doctor verification section and verification audit logs only; no access to user financial data, payout records, or system health panels.
4. THE Admin_Console SHALL define the following permission scope for Support_Admin: read access to user profiles (excluding raw mental health data), write access to account flags, trust and safety notes, and account suspension actions; no access to doctor documents, financial records, or system logs.
5. THE Admin_Console SHALL define the following permission scope for Moderation_Admin: read and write access to the community moderation queue, flagged post actions, and moderation audit logs; no access to user financial data, doctor verification documents, or system health panels.
6. THE Admin_Console SHALL define the following permission scope for Finance_Admin: read and write access to the revenue summary, booking revenue, payout processing, refund actions, and finance audit logs; no access to user mental health data, doctor verification documents, or system health panels.
7. THE Admin_Console SHALL define the following permission scope for Developer_Ops: read access to system health panels, API health, worker health, queue status, error rates, deployment version, and log access; write access limited to triggering manual queue retries and clearing stuck jobs; no access to user data, doctor documents, or financial records.
8. WHEN an operator attempts to access a console section outside their role's permission scope, THE Admin_Console SHALL return a 403 response and display a role-restricted access message without revealing the existence of the restricted data.
9. THE Admin_Console SHALL require Super_Admin approval to elevate any operator account to Super_Admin or Finance_Admin role.
10. IF an operator account has not been active for 90 consecutive days, THEN THE Admin_Console SHALL automatically deactivate the account and log the deactivation to the Audit_Log.

---

### Requirement 2: Main Admin Dashboard Overview

**User Story:** As a Super_Admin or Support_Admin, I want a single overview screen that surfaces the most important platform metrics at a glance, so that I can assess platform health and prioritize my work without navigating to multiple sections.

#### Acceptance Criteria

1. THE Admin_Console SHALL display the following top-level metrics on the main dashboard overview: total registered users, daily active users (last 24 hours), weekly active users (last 7 days), new signups today, total doctors, verified doctors, pending verification count, total bookings, completed sessions, cancelled bookings, no-show count, total AI chat messages, crisis flags (all time and last 7 days), reports generated, and a platform revenue summary (current month).
2. THE Admin_Console SHALL structure the overview information hierarchy in the following order: platform health status bar (green/amber/red), key metric tiles row, pending action alerts (verification queue depth, moderation queue depth, unresolved crisis flags), recent activity feed, and quick navigation shortcuts to each major section.
3. WHEN the pending verification queue contains more than 5 unreviewed applications, THE Admin_Console SHALL display a highlighted alert tile on the overview with the queue count and a direct link to the Verification_Queue.
4. WHEN the moderation queue contains posts flagged as severity critical (self-harm encouragement), THE Admin_Console SHALL display a critical alert banner at the top of the overview that persists until all critical-severity posts are reviewed.
5. THE Admin_Console SHALL display a 7-day trend sparkline alongside each key metric tile to indicate whether the metric is increasing, stable, or decreasing.
6. THE Admin_Console SHALL display a recent activity feed on the overview showing the last 10 events across: new user signups, new doctor applications, completed bookings, crisis flag triggers, and moderation actions — each with a timestamp and a link to the relevant detail view.
7. WHEN a Super_Admin views the overview, THE Admin_Console SHALL display all metric tiles and alert sections. WHEN a role-scoped operator views the overview, THE Admin_Console SHALL display only the metric tiles and alerts relevant to their permission scope.
8. THE Admin_Console SHALL refresh overview metrics automatically every 60 seconds without requiring a full page reload, using a polling or server-sent event strategy.

---

### Requirement 3: Doctor Verification Section

**User Story:** As a Verification_Admin, I want a structured workflow for reviewing and approving doctor applications, so that only qualified and verified professionals are listed on the platform.

#### Acceptance Criteria

1. THE Admin_Console SHALL display the Verification_Queue as a paginated list of doctor applications sorted by submission date ascending (oldest first), showing for each entry: doctor name, category, submission date, days in queue, and current verification layer status for all three layers (identity, credential, platform).
2. THE Admin_Console SHALL highlight any application that has been in the Verification_Queue for more than 48 hours with a visual SLA breach indicator (amber at 36 hours, red at 48 hours).
3. WHEN a Verification_Admin opens a doctor application, THE Admin_Console SHALL display the full verification detail view including: personal information, professional credentials, all three Verification_Layer statuses, submitted document list with on-demand Signed_URL access, profile completeness score, and the verification history log for that doctor.
4. THE Admin_Console SHALL provide per-layer action controls in the verification detail view: for each of the three Verification_Layers, the admin can set the status to verified, rejected, or needs_correction, and must enter a notes field before confirming any non-pending status change.
5. WHEN a Verification_Admin sets any layer status to rejected or needs_correction, THE Admin_Console SHALL require a non-empty notes field explaining the reason before the action can be submitted.
6. THE Admin_Console SHALL generate a Signed_URL for each doctor document on demand (not on page load), with a TTL of 15 minutes, and display the document in a secure in-console viewer — never exposing the raw Cloudinary URL.
7. WHEN all three Verification_Layers reach verified status and platform approval is marked as reviewed, THE Admin_Console SHALL automatically update the doctor's overall verificationStatus to approved and isVerified to true, and log the action to the Audit_Log with the admin's ID, the doctor's ID, and a timestamp.
8. THE Admin_Console SHALL display a verification history timeline on each doctor's detail view showing every status change across all layers, with the acting admin's display name, the action taken, the notes provided, and the timestamp.
9. THE Admin_Console SHALL display a profile completeness checklist on the verification detail view, indicating which required fields (bio, photo, availability, session fees, bank details) are populated and which are missing.
10. IF a doctor's registration expiry date is within 30 days of the current date, THEN THE Admin_Console SHALL display a renewal alert on the doctor's verification detail view and in the Verification_Queue list.
11. THE Admin_Console SHALL provide a bulk action control on the Verification_Queue list allowing a Verification_Admin to select multiple pending applications and assign them to a specific reviewer or mark them as under_review simultaneously.

---

### Requirement 4: User Management Section

**User Story:** As a Support_Admin, I want to search for and review user accounts with appropriate privacy safeguards, so that I can assist users and take trust and safety actions without accessing sensitive mental health data unnecessarily.

#### Acceptance Criteria

1. THE Admin_Console SHALL provide a user search interface supporting search by display name (partial match), email address (exact match), phone number (exact match), and user ID, with results paginated at 20 per page.
2. THE Admin_Console SHALL display the following fields on a user's admin profile view: display name, avatar, age group, gender, account creation date, last active date, auth method, email verified status, phone verified status, role, risk level, wellness score, onboarding completion status, subscription plan, and account flags.
3. THE Admin_Console SHALL NOT display the following fields to any admin role in the user management section: raw journal entries, raw chat message content, raw mood log entries, raw assessment responses, or emergency contact details — these fields are private mental health data and must not be surfaced in the admin console.
4. THE Admin_Console SHALL display aggregate wellness indicators on the user profile view (current risk level, wellness score, streak days, last check-in date) without exposing the underlying data records that produced them.
5. THE Admin_Console SHALL provide the following support actions on a user profile: send password reset email, verify email manually, verify phone manually, add a trust and safety note (internal, not visible to user), flag account for review, suspend account (with mandatory reason field), and unsuspend account.
6. WHEN a Support_Admin suspends a user account, THE Admin_Console SHALL require a non-empty suspension reason, log the action to the Audit_Log with the admin ID, user ID, reason, and timestamp, and increment the user's tokenVersion to invalidate all active sessions.
7. THE Admin_Console SHALL display a trust and safety notes panel on each user profile showing all internal notes added by support admins, with the note author, timestamp, and note content — visible only to Support_Admin and Super_Admin roles.
8. THE Admin_Console SHALL display a user's booking history summary on the admin profile view (total bookings, completed sessions, cancelled sessions, no-shows) without exposing session content or doctor notes.
9. WHEN a Support_Admin views a user profile, THE Admin_Console SHALL log the access event to the Audit_Log with the admin ID, user ID, and timestamp, to maintain a sensitive data access trail.
10. THE Admin_Console SHALL display a feature flags panel on the user profile view allowing a Super_Admin to toggle individual feature flags (voiceAssistant, teleconsultation, corporateDashboard) for that user without a deployment.


---

### Requirement 5: Booking and Session Operations

**User Story:** As a Support_Admin or Finance_Admin, I want visibility into the full lifecycle of bookings and sessions, so that I can resolve disputes, track no-shows, and monitor payment and payout status.

#### Acceptance Criteria

1. THE Admin_Console SHALL provide a booking operations view with a searchable, filterable list of all bookings, supporting filters for: status (upcoming, in_progress, completed, cancelled, no_show), payment status (pending, paid, failed, refunded, refund_pending), date range, doctor name, and user display name.
2. THE Admin_Console SHALL display the following fields on each booking record in the operations view: booking ID, user display name, doctor name, date, time, duration, mode, amount, currency, payment status, payment method, booking status, cancellation reason (if cancelled), cancelled by (if cancelled), and session room ID.
3. THE Admin_Console SHALL display a booking detail view accessible from the operations list, showing all booking fields plus: reminder sent status, confirmation sent status, follow-up date, session summary availability (yes/no — not the content), and the full payment transaction trail.
4. THE Admin_Console SHALL provide the following admin actions on a booking detail view: cancel booking (with mandatory reason field, logged to Audit_Log), mark as no-show (for either party, logged), initiate refund (Finance_Admin only, logged), and resend confirmation notification.
5. WHEN a Support_Admin or Finance_Admin cancels a booking from the admin console, THE Admin_Console SHALL require a cancellation reason, set cancelledBy to admin, log the action to the Audit_Log, and trigger the appropriate notification to both the user and the doctor.
6. THE Admin_Console SHALL display a no-show tracking panel showing the count of no-shows per doctor and per user over the last 30 days, 90 days, and all time, to support pattern detection and dispute resolution.
7. THE Admin_Console SHALL display a session state visibility panel showing all bookings currently in in_progress status, with the session room ID, start time, elapsed duration, and a flag if the session has exceeded its booked duration by more than 10 minutes.
8. THE Admin_Console SHALL display a report generation visibility panel showing which completed bookings have an associated Session_Summary and which do not, to identify gaps in the post-session pipeline.
9. WHERE the payment module is active, THE Admin_Console SHALL display a payout monitoring panel showing each doctor's Payout_Ledger fields: total gross, total net, total commission, pending payout, completed payout, last payout date, and last payout amount — accessible to Finance_Admin and Super_Admin only.

---

### Requirement 6: Community and Forum Moderation

**User Story:** As a Moderation_Admin, I want a structured moderation queue with clear severity levels and content actions, so that I can keep the community forum safe for vulnerable users efficiently.

#### Acceptance Criteria

1. THE Admin_Console SHALL display the Moderation_Queue as a list of forum posts with moderationStatus of auto_hidden, under_review, or escalated, sorted by severity descending (critical first) and then by report count descending.
2. THE Admin_Console SHALL display the following fields on each item in the Moderation_Queue: post content (full text), author display name (anonymized — no real name or email), post category, report count, AI classification result (if available), moderation reason, current moderationStatus, and time since submission.
3. THE Admin_Console SHALL classify moderation queue items into three severity tiers displayed visually: critical (self-harm encouragement, immediate threat), high (abuse, harassment, medical misinformation), and standard (guideline violations, spam).
4. THE Admin_Console SHALL provide the following content actions on each moderation queue item: approve (restore to visible), remove (set moderationStatus to removed), escalate (set to escalated and notify Super_Admin), warn user (send an internal platform notification to the post author), and suspend user from forum (7-day posting ban, logged to Audit_Log).
5. WHEN a Moderation_Admin removes a post, THE Admin_Console SHALL require a removal reason, log the action to the Audit_Log with admin ID, post ID, reason, and timestamp, and replace the post content with a moderation notice visible to all users.
6. THE Admin_Console SHALL display a moderation log panel showing all moderation actions taken in the last 30 days, filterable by action type, admin, and severity — accessible to Moderation_Admin and Super_Admin.
7. WHEN a forum post is classified as critical severity (self-harm encouragement), THE Admin_Console SHALL immediately hide the post from public view, escalate it to the top of the Moderation_Queue, and send a push notification to all online Moderation_Admin and Super_Admin accounts.
8. THE Admin_Console SHALL display an abuse report detail view for each reported post, showing all individual reports with the reporting user's display name (anonymized), the reported reason, and the report timestamp.
9. THE Admin_Console SHALL display a community health summary panel on the moderation section overview showing: total posts (last 7 days), flagged posts (last 7 days), removal rate, average time to review, and top reported categories.
10. THE Admin_Console SHALL provide a graduated sanctions panel on each user's moderation history view, showing all prior warnings, temporary bans, and permanent bans, to support consistent enforcement decisions.

---

### Requirement 7: AI Operations Section

**User Story:** As a Developer_Ops or Super_Admin, I want visibility into the AI chat system's operational health, so that I can detect degradation, monitor safety, and ensure the summary generation pipeline is functioning correctly.

#### Acceptance Criteria

1. THE Admin_Console SHALL display the following AI operations metrics on the AI operations section: average AI response latency (last 1 hour, last 24 hours), p95 AI response latency, model usage distribution (percentage of responses served by each Gemini model in the fallback chain), total AI messages (last 24 hours), AI failure rate (percentage of requests that exhausted all fallback models), and smart fallback trigger count.
2. THE Admin_Console SHALL display a crisis flag operations panel showing: total crisis flags (last 24 hours, last 7 days, last 30 days), crisis flags by severity level (critical, high, moderate), and a list of the most recent 20 crisis-flagged messages with user display name (anonymized), crisis level, timestamp, and a flag indicating whether the user has been contacted by support.
3. THE Admin_Console SHALL display a summary generation queue health panel showing: total Session_Summary records pending generation, average generation time, failed generation count (last 24 hours), and a list of bookings where summary generation has been pending for more than 30 minutes.
4. THE Admin_Console SHALL display a prompt and response safety monitoring panel showing: count of AI responses that triggered the post-processing safety filter (medication name or diagnostic label detection) in the last 24 hours, and a sample of the last 5 filtered responses (content redacted, showing only the filter trigger category).
5. WHEN the AI failure rate exceeds 5% over any 15-minute window, THE Admin_Console SHALL display a critical alert on the AI operations section and on the main overview dashboard.
6. THE Admin_Console SHALL display a model health status panel showing the current success rate for each Gemini model in the fallback chain over the last 5 minutes, to support manual fallback chain adjustments.
7. THE Admin_Console SHALL display a daily AI usage summary showing total tokens consumed (estimated), total Gemini API calls, and a breakdown by model — to support cost monitoring and quota management.


---

### Requirement 8: Notifications and Communication Operations

**User Story:** As a Support_Admin or Developer_Ops, I want visibility into the notification delivery pipeline, so that I can identify failures, retry stuck messages, and confirm that users are receiving critical communications.

#### Acceptance Criteria

1. THE Admin_Console SHALL display a notification operations overview showing: total notifications sent (last 24 hours), email delivery success rate, WhatsApp delivery success rate, push notification delivery success rate, and total failed notifications (last 24 hours).
2. THE Admin_Console SHALL display an email delivery status panel showing the last 100 outbound emails with: recipient (anonymized — display name only, no raw email address), notification type (welcome, OTP, session reminder, weekly report, crisis alert, verification update), delivery status (sent, delivered, bounced, failed), and timestamp.
3. THE Admin_Console SHALL display a WhatsApp delivery status panel showing the last 100 outbound WhatsApp messages with: recipient (anonymized), message type, delivery status, and timestamp — visible only to Support_Admin and Super_Admin.
4. THE Admin_Console SHALL display a reminder queue panel showing all upcoming session reminders scheduled to be sent in the next 2 hours, with the booking ID, user display name (anonymized), doctor name, session time, and reminder status (pending, sent, failed).
5. THE Admin_Console SHALL display a failure and retry panel showing all notification delivery failures in the last 24 hours, grouped by notification type and channel, with a retry action available for each failed item — retry actions are logged to the Audit_Log.
6. WHEN a crisis alert email fails to deliver after 3 retry attempts, THE Admin_Console SHALL escalate the failure to a critical alert on the main overview dashboard and on the AI operations section.
7. THE Admin_Console SHALL display a notification preference compliance summary showing the percentage of users who have opted in to each notification channel (email, WhatsApp, push), to support communication strategy decisions without exposing individual user preferences.

---

### Requirement 9: Revenue and Finance Section

**User Story:** As a Finance_Admin, I want a complete view of platform revenue, doctor payouts, refunds, and financial audit records, so that I can manage financial operations accurately and maintain a clean audit trail.

#### Acceptance Criteria

1. THE Admin_Console SHALL display a revenue summary panel showing: total gross revenue (all time, current month, last month), platform commission earned (20% of gross), total net paid to doctors (80% of gross), total refunds issued, and net platform revenue after refunds — accessible to Finance_Admin and Super_Admin only.
2. THE Admin_Console SHALL display a booking revenue breakdown panel showing revenue by time period (daily, weekly, monthly), by doctor category, and by session duration, with a downloadable CSV export option.
3. THE Admin_Console SHALL display a payout status panel listing all doctors with a pending payout amount greater than zero, showing: doctor name, category, pending payout amount, last payout date, last payout amount, and payout status (pending, requested, paid) — with a process payout action available for Finance_Admin.
4. WHEN a Finance_Admin initiates a payout for a doctor, THE Admin_Console SHALL display a confirmation dialog showing the payout amount, the doctor's bank details summary (account name and last 4 digits only — never full account number), and require explicit confirmation before processing — the action is logged to the Audit_Log with the admin ID, doctor ID, amount, and timestamp.
5. THE Admin_Console SHALL display a refunds panel showing all bookings with paymentStatus of refunded or refund_pending, with: booking ID, user display name (anonymized), doctor name, original amount, refund amount, refund reason, and refund date — with an initiate refund action for Finance_Admin.
6. THE Admin_Console SHALL display a finance audit log panel showing all financial actions taken by admin operators in the last 90 days: payout processing, refund initiation, booking cancellation with refund, and coupon creation or deactivation — each with admin ID, action type, affected record ID, amount, and timestamp.
7. WHERE the payment reconciliation module is active, THE Admin_Console SHALL display a reconciliation panel showing the difference between Razorpay settlement records and the platform's internal booking revenue records for each settlement period, flagging any discrepancies greater than INR 1 for manual review.
8. THE Admin_Console SHALL display a coupon management panel showing all active and inactive coupons with: coupon code, discount type, discount value, usage count, usage limit, expiry date, and created by — with create, deactivate, and delete actions available to Finance_Admin and Super_Admin.

---

### Requirement 10: System Health and Developer Console

**User Story:** As a Developer_Ops, I want a real-time view of all system components, so that I can detect and diagnose infrastructure issues before they affect users.

#### Acceptance Criteria

1. THE Admin_Console SHALL display a system health overview panel showing the current status (healthy, degraded, down) for each of the following components: Express API server, MongoDB Atlas connection, Redis connection, Socket.io server, BullMQ email queue, BullMQ report queue, BullMQ AI queue, BullMQ booking queue, Gemini AI API, Razorpay API, Daily.co API, Cloudinary API, and email service (Nodemailer/SMTP).
2. THE Admin_Console SHALL display an API health panel showing: requests per minute (last 5 minutes), p50 and p95 response times (last 5 minutes), error rate (4xx and 5xx separately), and the top 5 slowest endpoints by p95 response time in the last hour.
3. THE Admin_Console SHALL display a worker health panel showing: active BullMQ workers, jobs completed (last hour), jobs failed (last hour), jobs in dead letter queue, and average job processing time per queue.
4. THE Admin_Console SHALL display a database status panel showing: MongoDB Atlas connection pool utilization (active connections / max pool size), current operation count, slow query count (queries exceeding 100ms in the last hour), and Atlas cluster tier.
5. THE Admin_Console SHALL display a queue status panel showing for each BullMQ queue: queue name, waiting job count, active job count, completed job count (last hour), failed job count (last hour), and a list of the last 5 failed jobs with their error message and retry count.
6. THE Admin_Console SHALL display a deployment version panel showing: current backend version (from package.json or a VERSION file), current frontend version, last deployment timestamp, and the Git commit hash of the running build.
7. THE Admin_Console SHALL display an error rate panel showing: total 5xx errors (last 1 hour, last 24 hours), error rate as a percentage of total requests, and a list of the last 20 server errors with endpoint, error message, and timestamp — accessible to Developer_Ops and Super_Admin only.
8. THE Admin_Console SHALL display an uptime panel showing: API server uptime since last restart, and a 30-day uptime percentage calculated from health check ping history.
9. THE Admin_Console SHALL provide a log access panel allowing Developer_Ops to view the last 500 structured log lines from the Winston logger, filterable by log level (error, warn, info) and by a keyword search — log lines containing user PII must be masked before display.
10. THE Admin_Console SHALL display an environment awareness indicator in the console header showing the current environment (development, staging, production) in a visually distinct color (green for production, amber for staging, blue for development) so that operators always know which environment they are acting on.
11. WHEN any system component transitions from healthy to degraded or down, THE Admin_Console SHALL display a system alert banner on the overview dashboard and on the System_Health_Panel, and send an alert notification to all Developer_Ops and Super_Admin accounts.


---

### Requirement 11: Audit and Security Logs

**User Story:** As a Super_Admin, I want a comprehensive, tamper-evident audit trail of all sensitive admin actions and security events, so that I can investigate incidents, demonstrate compliance, and detect insider threats.

#### Acceptance Criteria

1. THE Admin_Console SHALL display an audit log viewer showing all AuditLog records, filterable by: action type, admin user ID, affected resource type (user, doctor, booking, forum_post, payout), date range, and IP address — paginated at 50 records per page.
2. THE Admin_Console SHALL log the following admin actions to the AuditLog automatically, without requiring manual logging calls in each controller: doctor verification layer updates, user account suspension and unsuspension, user account deletion, forum post removal, booking cancellation by admin, payout processing, refund initiation, bulk data export, admin login, admin login failure, and any change to a user's role.
3. THE Admin_Console SHALL display a sensitive data access log panel showing all instances where an admin viewed a user profile, a doctor's verification documents, or a financial record — with admin ID, resource type, resource ID, and timestamp — accessible to Super_Admin only.
4. THE Admin_Console SHALL display a failed login spike panel showing: failed admin login attempts in the last 5 minutes, last hour, and last 24 hours — with a visual alert if the rate exceeds 10 failed attempts in any 5-minute window from any single IP.
5. THE Admin_Console SHALL display a suspicious activity flags panel showing automatically detected anomalies: an admin account accessing more than 50 user profiles in 1 hour, a doctor account accessing patient data outside active booking hours, any authenticated API call returning a 403 response, and any refresh token used after logout (tokenVersion mismatch).
6. THE Admin_Console SHALL display a doctor verification changes log showing all verification status changes across all doctors in the last 90 days, with the acting admin, the doctor affected, the layer changed, the old status, the new status, the notes provided, and the timestamp.
7. THE Admin_Console SHALL display a moderation actions log showing all forum moderation actions in the last 90 days, with the acting admin, the post affected, the action taken, the reason, and the timestamp.
8. THE Admin_Console SHALL enforce that AuditLog records are append-only — no update or delete operations on the AuditLog collection are permitted from any admin console action or API endpoint.
9. THE Admin_Console SHALL provide an audit log export function available to Super_Admin only, generating a CSV export of all AuditLog records for a specified date range — the export action itself is logged to the AuditLog.
10. THE Admin_Console SHALL retain AuditLog records for a minimum of 2 years before any archival or deletion, in compliance with the DPDP Act 2023 data retention requirements.

---

### Requirement 12: Admin UX Recommendations

**User Story:** As an operator of any role, I want an admin console interface that is dense enough to be efficient but readable enough to avoid errors, so that I can complete my work accurately without cognitive overload.

#### Acceptance Criteria

1. THE Admin_Console SHALL use a high-density table layout for list views (verification queue, user list, booking operations, moderation queue, audit log) with a minimum of 8 rows visible without scrolling on a 1080p display, using compact row height and clear typographic hierarchy.
2. THE Admin_Console SHALL provide persistent filter and search controls on all list views, with applied filters displayed as removable chips above the list so that operators always know what filters are active.
3. THE Admin_Console SHALL support drill-down navigation from every list row to a detail view, with a breadcrumb trail showing the navigation path (e.g., Verification Queue > Dr. [Name] > Identity Layer) and a back navigation control.
4. THE Admin_Console SHALL implement a two-step confirmation pattern for all Destructive_Actions: the first step presents a confirmation dialog summarizing the action and its consequences; the second step requires the operator to type a confirmation phrase (e.g., the affected record's ID or the word CONFIRM) before the action is submitted.
5. WHEN a Destructive_Action requires a reason field (suspension, removal, cancellation, rejection), THE Admin_Console SHALL disable the confirm button until the reason field contains at least 10 characters, to prevent accidental empty-reason submissions.
6. THE Admin_Console SHALL implement role-aware visibility throughout the interface: navigation items, action buttons, and data panels that the current operator's role cannot access SHALL be hidden entirely — not shown as disabled — to reduce visual noise and prevent confusion.
7. THE Admin_Console SHALL display inline contextual help tooltips on all non-obvious fields and actions, explaining what the field means and what the action will do, accessible via a hover or tap on an info icon adjacent to the field label.
8. THE Admin_Console SHALL display a loading skeleton for all data panels while data is being fetched, and an error state with a retry action if the fetch fails — never showing a blank panel without explanation.
9. THE Admin_Console SHALL support keyboard navigation for all primary workflows: tab through form fields, enter to submit, escape to cancel a dialog, and arrow keys to navigate list rows.
10. THE Admin_Console SHALL display timestamps in the operator's local timezone with a tooltip showing the UTC equivalent, to prevent timezone confusion in a distributed team.

---

### Requirement 13: Suggested Frontend Architecture for Admin Console

**User Story:** As a frontend developer, I want a clear frontend architecture recommendation for the admin console, so that I can build it as a maintainable, role-aware, and performant internal application.

#### Acceptance Criteria

1. THE Admin_Console SHALL be implemented as a separate Next.js route group under the path prefix /admin, isolated from the patient-facing application routes, with its own layout component (AdminLayout) that renders the admin navigation sidebar, the environment indicator, and the role-aware header.
2. THE Admin_Console SHALL use a dedicated admin authentication guard (AdminAuthGuard) applied at the /admin route group level, which verifies that the authenticated user has a role of admin, developer, or a sub-role defined in the admin role system — redirecting to /login if not authenticated and to /unauthorized if authenticated but not an admin role.
3. THE Admin_Console SHALL implement a Role_Guard component that accepts a requiredRoles prop (array of allowed roles) and conditionally renders its children only when the current operator's role is included — used to gate individual sections, panels, and action buttons within pages.
4. THE Admin_Console SHALL structure the admin navigation sidebar with the following top-level sections, each visible only to roles with access: Overview, Doctor Verification, User Management, Bookings and Sessions, Community Moderation, AI Operations, Notifications, Revenue and Finance, System Health, and Audit Logs — with active section highlighted and unread alert counts displayed as badges.
5. THE Admin_Console SHALL implement a data refresh strategy using SWR or React Query with the following refresh intervals: overview metrics every 60 seconds, system health panels every 30 seconds, moderation queue every 30 seconds, verification queue every 120 seconds, and audit logs on demand only.
6. THE Admin_Console SHALL implement optimistic UI updates for moderation actions (approve, remove) and verification layer updates, reverting to the server state if the API call fails and displaying an inline error notification.
7. THE Admin_Console SHALL use a shared AdminTable component for all list views, accepting columns, data, filters, pagination config, and row action definitions as props — ensuring consistent layout, keyboard navigation, and loading/error states across all sections.
8. THE Admin_Console SHALL implement a global notification tray in the admin header that displays real-time alerts (critical moderation escalations, system health degradation, SLA breach warnings) pushed via Server-Sent Events or WebSocket from the backend — the tray shows unread count and a dropdown of the last 10 alerts.
9. THE Admin_Console SHALL implement a confirmation dialog component (ConfirmDialog) used for all Destructive_Actions, accepting action label, consequence description, and an optional confirmation phrase requirement as props — ensuring consistent destructive action UX across all sections.
10. THE Admin_Console SHALL be built mobile-responsive for tablet viewports (768px–1024px) as a secondary priority, with the sidebar collapsing to an icon-only rail and tables switching to card-based layouts — full mobile support is not required for the initial release.


---

### Requirement 14: Suggested Backend APIs and Data Model Concepts for Admin Console

**User Story:** As a backend developer, I want a clear API and data model architecture for the admin console, so that I can build the required endpoints in a consistent, secure, and maintainable way.

#### Acceptance Criteria

1. THE Admin_Console backend SHALL organize all admin API endpoints under the /api/admin prefix, protected by a requireAdmin middleware chain that applies protect (JWT validation) followed by a role check against the allowed roles for each endpoint group — no admin endpoint shall be reachable without both middleware layers.

2. THE Admin_Console backend SHALL expose the following metrics endpoints, each returning aggregated data only (no raw user records):
   - GET /api/admin/stats — platform overview metrics (already partially implemented in adminController.getAdminStats; extend to include all 16 metrics defined in Requirement 2)
   - GET /api/admin/stats/ai — AI operations metrics (latency, model distribution, failure rate, crisis flag counts, summary queue health)
   - GET /api/admin/stats/notifications — notification delivery metrics (email, WhatsApp, push success and failure rates)
   - GET /api/admin/stats/revenue — revenue summary, commission, net payout, refund totals (Finance_Admin only)
   - GET /api/admin/stats/system — system health snapshot (API health, worker health, queue depths, DB connection pool)

3. THE Admin_Console backend SHALL expose the following verification endpoints:
   - GET /api/admin/doctors/verification-queue — paginated list of doctors with verificationStatus of pending or under_review, sorted by createdAt ascending
   - GET /api/admin/doctors/:id/verification — full doctor verification detail including all three layer statuses, document list, and verification history (already implemented in adminController.getDoctorVerificationDetail; extend to include verification history and profile completeness score)
   - PUT /api/admin/doctors/:id/verification-layer — update a single verification layer status (already implemented in adminController.updateDoctorVerificationLayer; extend to enforce non-empty notes on rejection)
   - GET /api/admin/doctors/:id/documents/:docType — generate and return a Signed_URL for a specific doctor document (15-minute TTL); never return raw Cloudinary URLs

4. THE Admin_Console backend SHALL expose the following moderation endpoints:
   - GET /api/admin/moderation/queue — paginated moderation queue with severity classification, report count, and AI classification result
   - PUT /api/admin/moderation/:postId/action — apply a moderation action (approve, remove, escalate) with a mandatory reason field; log to AuditLog
   - POST /api/admin/moderation/:postId/warn-user — send a platform notification to the post author with the warning reason
   - POST /api/admin/moderation/:userId/forum-ban — apply a 7-day forum posting ban to a user; log to AuditLog
   - GET /api/admin/moderation/log — paginated moderation action history, filterable by action type, admin, and date range

5. THE Admin_Console backend SHALL expose the following finance endpoints (all require Finance_Admin or Super_Admin role):
   - GET /api/admin/finance/revenue — revenue summary with time period breakdown
   - GET /api/admin/finance/payouts — list of doctors with pending payout amounts
   - POST /api/admin/finance/payouts/:doctorId/process — initiate a payout for a doctor; require confirmation; log to AuditLog
   - POST /api/admin/finance/refunds/:bookingId — initiate a refund for a booking; log to AuditLog
   - GET /api/admin/finance/audit-log — paginated financial audit log
   - GET /api/admin/finance/coupons — list all coupons with usage stats
   - POST /api/admin/finance/coupons — create a new coupon
   - PUT /api/admin/finance/coupons/:id/deactivate — deactivate a coupon

6. THE Admin_Console backend SHALL expose the following system health endpoints (Developer_Ops and Super_Admin only):
   - GET /api/admin/system/health — full system health snapshot for all components
   - GET /api/admin/system/queues — BullMQ queue status for all queues (waiting, active, completed, failed counts)
   - GET /api/admin/system/queues/:queueName/failed — list of failed jobs in a specific queue with error details
   - POST /api/admin/system/queues/:queueName/retry/:jobId — manually retry a failed job; log to AuditLog
   - GET /api/admin/system/logs — last 500 structured log lines, filterable by level and keyword, with PII masking applied server-side

7. THE Admin_Console backend SHALL expose the following audit endpoints (Super_Admin only for sensitive views):
   - GET /api/admin/audit — paginated AuditLog viewer with filters for action, resource, admin, date range, and IP
   - GET /api/admin/audit/export — CSV export of AuditLog for a date range; the export action itself is logged
   - GET /api/admin/audit/sensitive-access — log of admin accesses to user profiles, doctor documents, and financial records

8. THE Admin_Console backend SHALL extend the AuditLog model with the following additional fields to support the console's audit requirements:
   - adminId: ObjectId reference to the acting admin User record (distinct from userId which may refer to the affected user)
   - severity: String enum (info, warning, critical) — defaulting to info for routine actions, warning for destructive actions, critical for security events
   - affectedResourceType: String (user, doctor, booking, forum_post, payout, coupon, system) — for filtering
   - affectedResourceId: String — the ID of the affected record
   - notes: String — the reason or notes provided by the admin at the time of the action
   - environment: String (development, staging, production) — to distinguish audit records across environments

9. THE Admin_Console backend SHALL introduce a DoctorVerificationHistory sub-document array on the Doctor model (or a separate DoctorVerificationEvent collection) with the following fields per event: layer (identity, credential, platform), fromStatus, toStatus, adminId, notes, ipAddress, and timestamp — to power the verification history timeline in Requirement 3.

10. THE Admin_Console backend SHALL introduce a UserAdminNote model (or embed notes in the User model) with the following fields: userId, authorAdminId, noteContent, createdAt, and updatedAt — to support the trust and safety notes panel in Requirement 4, with read access restricted to Support_Admin and Super_Admin.

11. THE Admin_Console backend SHALL implement a rate limit of 60 requests per minute per admin account on all /api/admin/* endpoints, separate from the user-facing rate limits, to prevent automated scraping of platform data through admin credentials.

12. THE Admin_Console backend SHALL implement a PII masking utility applied to all log access endpoints and notification delivery panels, replacing email addresses with the pattern [first 2 chars]***@[domain], phone numbers with the pattern +91-XXXXX-[last 4 digits], and full names with display names only — ensuring raw PII is never surfaced in the console UI.

