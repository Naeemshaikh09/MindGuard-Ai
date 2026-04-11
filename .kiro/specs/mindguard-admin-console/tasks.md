# Implementation Plan: MindGuard Admin and Developer Console

## Overview

Build the admin console as a role-gated Next.js route group (`/admin/*`) backed by dedicated Express endpoints under `/api/admin/*`. Implementation proceeds in dependency order: data models first, then backend middleware and API, then frontend shell, then section pages, then real-time features, then tests.

The design document uses JavaScript/TypeScript throughout. The backend is Express + Mongoose (JavaScript); the frontend is Next.js (TypeScript).

## Tasks

- [ ] 1. Extend data models and add new collections
  - [ ] 1.1 Extend AuditLog model with new fields
    - Add `adminId`, `severity` (enum: info/warning/critical), `affectedResourceType`, `affectedResourceId`, `notes`, `environment` fields to `backend/models/AuditLog.js`
    - Add four new compound indexes: `{ adminId, createdAt }`, `{ affectedResourceType, createdAt }`, `{ severity, createdAt }`, `{ environment, createdAt }`
    - Add a Mongoose pre-hook that throws if `findByIdAndUpdate` or `deleteOne` is called on this model from any admin route context
    - _Requirements: 11.8, 14.8_

  - [ ] 1.2 Create DoctorVerificationEvent model
    - Create `backend/models/DoctorVerificationEvent.js` with fields: `doctorId`, `layer` (enum: identity/credential/platform), `fromStatus`, `toStatus`, `adminId`, `adminDisplayName`, `notes`, `ipAddress`, `timestamp`
    - Add indexes: `{ doctorId, timestamp: -1 }`, `{ adminId, timestamp: -1 }`
    - _Requirements: 3.8, 14.9_

  - [ ] 1.3 Create UserAdminNote model
    - Create `backend/models/UserAdminNote.js` with fields: `userId`, `authorAdminId`, `authorDisplayName`, `noteContent` (max 2000 chars), `createdAt`, `updatedAt`
    - Add index: `{ userId, createdAt: -1 }`
    - _Requirements: 4.7, 14.10_

  - [ ] 1.4 Extend User model role enum
    - Add `super_admin`, `verification_admin`, `support_admin`, `moderation_admin`, `finance_admin`, `developer_ops` to the `role` enum in `backend/models/User.js`
    - Existing `admin` and `developer` values remain for backward compatibility
    - _Requirements: 1.1, 14.1_

- [ ] 2. Implement backend middleware layer
  - [ ] 2.1 Implement `requireAdminRole` middleware
    - Create `backend/middleware/requireAdminRole.js`
    - Normalize legacy `admin` → `super_admin` and `developer` → `developer_ops`
    - Return 403 with the standard error shape if role not in `allowedRoles` and not `super_admin`
    - Attach `req.adminRole` for downstream use
    - _Requirements: 1.8, 14.1_

  - [ ]* 2.2 Write property test for `requireAdminRole` — Property 2
    - **Property 2: Unauthorized role access always returns 403**
    - **Validates: Requirements 1.8, 14.1**
    - Use `fast-check` `fc.constantFrom` over all role values × a representative set of restricted endpoints; assert status is always 403 when role lacks permission

  - [ ] 2.3 Implement `autoAuditLog` middleware
    - Create `backend/middleware/autoAuditLog.js`
    - Hook into `res.on('finish')` for all `POST`, `PUT`, `PATCH`, `DELETE` requests under `/api/admin/*` where `statusCode < 400`
    - Derive `action` string from method + path using a `deriveAction` helper
    - Derive `affectedResourceType` from path segments using a `deriveResourceType` helper
    - Derive `severity` (info/warning/critical) using a `deriveSeverity` helper
    - Write `AuditLog.create(...)` with all required fields
    - _Requirements: 11.2, 14.8_

  - [ ] 2.4 Implement PII masking utility
    - Create `backend/utils/maskPII.js` exporting `maskEmail(str)`, `maskPhone(str)`, `maskBankAccount(str)`
    - `maskEmail`: returns `[first 2 chars]***@[domain]`
    - `maskPhone`: returns `+91-XXXXX-[last 4 digits]`
    - `maskBankAccount`: replaces all but last 4 digits with `*`
    - _Requirements: 14.12_

  - [ ]* 2.5 Write property tests for PII masking — Properties 10 and 11
    - **Property 10: Bank account masking preserves only last 4 digits**
    - **Property 11: PII masking produces correct output format**
    - **Validates: Requirements 9.4, 14.12**
    - Use `fast-check` `fc.string` generators; assert output format invariants for all valid inputs

  - [ ] 2.6 Implement admin rate limiter and wire middleware into server
    - Add a 60 req/min per-admin-account rate limiter (using `express-rate-limit` keyed on `req.user._id`) applied to all `/api/admin/*` routes in `backend/server.js`
    - Mount `autoAuditLog` as a router-level middleware on the admin router
    - _Requirements: 14.11_

- [ ] 3. Implement backend admin controllers and routes — Stats and Overview
  - [ ] 3.1 Extend `getAdminStats` to return all 16 required metrics
    - Modify `backend/controllers/adminController.js` `getAdminStats` to add missing metrics: `noShowCount`, `reportsGenerated`, `crisisFlagsLast7Days`, `platformRevenueCurrentMonth`
    - Add role check using `requireAdminRole` (replace the existing `isAdmin` guard)
    - _Requirements: 2.1, 14.2_

  - [ ] 3.2 Implement AI stats, notification stats, revenue stats, and system stats endpoints
    - Add `getAIStats`, `getNotificationStats`, `getRevenueStats`, `getSystemStats` handlers in `backend/controllers/adminController.js`
    - `getAIStats`: query `ChatMessage` for latency percentiles, model distribution, failure rate, crisis flag counts, summary queue depth
    - `getNotificationStats`: query `Notification` collection for delivery success/failure rates by channel
    - `getRevenueStats`: aggregate `Booking` for gross, commission, net, refunds — role-gated to `finance_admin`/`super_admin`
    - `getSystemStats`: return component health snapshot (DB ping, Redis ping, queue depths)
    - _Requirements: 7.1, 8.1, 9.1, 10.1, 14.2_

  - [ ] 3.3 Implement SSE alert stream endpoint
    - Add `GET /api/admin/alerts/stream` handler that opens an SSE connection
    - Push events for: critical moderation escalations, system health degradation, SLA breach warnings
    - Store connected SSE clients in a module-level `Map` keyed by admin user ID
    - Export a `pushAdminAlert(event)` function for use by other controllers
    - _Requirements: 2.4, 13.8_

  - [ ] 3.4 Create admin routes file and wire all stats routes
    - Create `backend/routes/adminRoutes.js`
    - Mount `protect` → `requireAdminRole` chain on all routes
    - Register stats routes: `GET /stats`, `GET /stats/ai`, `GET /stats/notifications`, `GET /stats/revenue`, `GET /stats/system`, `GET /recent-activity`, `GET /alerts/stream`
    - Mount router at `/api/admin` in `backend/server.js`
    - _Requirements: 14.1, 14.2_

- [ ] 4. Implement backend admin controllers and routes — Doctor Verification
  - [ ] 4.1 Extend doctor verification detail endpoint
    - Modify `getDoctorVerificationDetail` in `adminController.js` to include: verification history (from `DoctorVerificationEvent`), profile completeness score (computed from required fields), and registration expiry alert flag
    - _Requirements: 3.3, 3.9, 3.10, 14.3_

  - [ ] 4.2 Extend verification layer update endpoint
    - Modify `updateDoctorVerificationLayer` to: enforce non-empty `notes` when status is `rejected` or `needs_correction`, create a `DoctorVerificationEvent` record on every layer change, replace `logAdminAction` call with the new `autoAuditLog` middleware pattern
    - _Requirements: 3.4, 3.5, 3.7, 14.3_

  - [ ]* 4.3 Write property test for verification state machine — Property 3
    - **Property 3: Verification state machine is deterministic**
    - **Validates: Requirements 3.7**
    - Use `fast-check` `fc.constantFrom` over all combinations of `identityStatus`, `credentialStatus`, `platformReviewed`; assert computed `verificationStatus` matches the state machine rules exactly

  - [ ] 4.4 Implement verification queue list and bulk-assign endpoints
    - Add `GET /api/admin/doctors/verification-queue` — paginated, sorted by `createdAt` ascending, with SLA breach flag computed per entry
    - Add `POST /api/admin/doctors/bulk-assign` — accepts array of doctor IDs and a reviewer ID; sets `verificationStatus` to `under_review`
    - _Requirements: 3.1, 3.2, 3.11, 14.3_

  - [ ]* 4.5 Write property test for SLA breach classifier — Property 4
    - **Property 4: SLA breach classifier is monotonically correct**
    - **Validates: Requirements 3.2**
    - Use `fast-check` `fc.integer` over elapsed hours; assert `none` < 36h, `amber` 36–47h, `red` >= 48h with no overlap

  - [ ] 4.6 Implement signed URL endpoint for doctor documents
    - Add `GET /api/admin/doctors/:id/documents/:docType` — generate a Cloudinary signed URL with 15-minute TTL on demand; never return the raw Cloudinary URL
    - _Requirements: 3.6, 14.3_

  - [ ] 4.7 Register all doctor verification routes in `adminRoutes.js`
    - _Requirements: 14.3_

- [ ] 5. Implement backend admin controllers and routes — User Management
  - [ ] 5.1 Implement user search and admin profile endpoints
    - Add `GET /api/admin/users` — search by display name (partial), email (exact), phone (exact), user ID; paginated at 20/page
    - Add `GET /api/admin/users/:id` — return admin profile projection that explicitly excludes `journalEntries`, `chatMessages`, `moodLogs`, `assessmentResponses`, `emergencyContact.phone`; log access to `AuditLog`
    - _Requirements: 4.1, 4.2, 4.3, 4.9, 14.2_

  - [ ]* 5.2 Write example-based unit test for prohibited fields — Property 6
    - **Property 6: Admin user profile response never contains prohibited fields**
    - **Validates: Requirements 4.3**
    - Assert that the response object for any user ID never contains the six prohibited field names

  - [ ] 5.3 Implement user action endpoints (suspend, unsuspend, verify, reset)
    - Add `POST /api/admin/users/:id/suspend` — require non-empty `reason`, increment `tokenVersion`, log to `AuditLog` with severity `warning`
    - Add `POST /api/admin/users/:id/unsuspend`
    - Add `POST /api/admin/users/:id/reset-password` — trigger password reset email
    - Add `POST /api/admin/users/:id/verify-email` and `POST /api/admin/users/:id/verify-phone`
    - _Requirements: 4.5, 4.6_

  - [ ]* 5.4 Write property test for suspension tokenVersion increment — Property 5
    - **Property 5: User suspension always increments tokenVersion**
    - **Validates: Requirements 4.6**
    - Use `fast-check` over user objects with arbitrary `tokenVersion` values; assert post-suspension value equals pre-suspension value + 1

  - [ ] 5.5 Implement user admin notes endpoints
    - Add `GET /api/admin/users/:id/notes` — role-gated to `support_admin`/`super_admin`
    - Add `POST /api/admin/users/:id/notes` — create `UserAdminNote` record
    - _Requirements: 4.7, 14.10_

  - [ ] 5.6 Implement feature flags endpoint
    - Add `PUT /api/admin/users/:id/feature-flags` — toggle `featureFlags.voiceAssistant`, `featureFlags.teleconsultation`, `featureFlags.corporateDashboard`; role-gated to `super_admin`
    - _Requirements: 4.10_

  - [ ] 5.7 Register all user management routes in `adminRoutes.js`
    - _Requirements: 14.2_

- [ ] 6. Implement backend admin controllers and routes — Bookings, Moderation, Finance, System, Audit
  - [ ] 6.1 Implement booking operations endpoints
    - Add `GET /api/admin/bookings` — filterable by status, paymentStatus, date range, doctor name, user name; paginated
    - Add `GET /api/admin/bookings/:id` — full booking detail with payment trail
    - Add `POST /api/admin/bookings/:id/cancel` — require reason, set `cancelledBy: 'admin'`, log to `AuditLog`, trigger notifications to user and doctor
    - Add `POST /api/admin/bookings/:id/mark-no-show`, `POST /api/admin/bookings/:id/resend-confirmation`
    - Add `GET /api/admin/bookings/in-progress` and `GET /api/admin/bookings/no-show-stats`
    - _Requirements: 5.1–5.9, 14.2_

  - [ ] 6.2 Implement moderation endpoints
    - Add `GET /api/admin/moderation/queue` — sorted by severity desc then reportCount desc; include AI classification result
    - Add `PUT /api/admin/moderation/:postId/action` — approve/remove/escalate; require reason; log to `AuditLog`; on `remove` replace post content with moderation notice
    - Add `POST /api/admin/moderation/:postId/warn-user` — send platform notification to post author
    - Add `POST /api/admin/moderation/:userId/forum-ban` — set 7-day ban flag; log to `AuditLog`
    - Add `GET /api/admin/moderation/log`
    - For `critical` severity posts: set `moderationStatus` to `auto_hidden` before responding; push SSE alert to all online moderation admins
    - _Requirements: 6.1–6.10, 14.4_

  - [ ]* 6.3 Write property test for moderation queue sort order — Property 7
    - **Property 7: Moderation queue sort order is stable and correct**
    - **Validates: Requirements 6.1**
    - Use `fast-check` `fc.array` of queue items with random severity and reportCount; assert sorted result has all critical before high before standard, and within each tier higher reportCount first

  - [ ] 6.4 Implement finance endpoints
    - Add `GET /api/admin/finance/revenue`, `GET /api/admin/finance/payouts`
    - Add `POST /api/admin/finance/payouts/:doctorId/process` — show bank details summary (account name + last 4 digits only via `maskBankAccount`); log to `AuditLog` with severity `warning`
    - Add `POST /api/admin/finance/refunds/:bookingId` — log to `AuditLog`
    - Add `GET /api/admin/finance/audit-log`, `GET /api/admin/finance/coupons`, `POST /api/admin/finance/coupons`, `PUT /api/admin/finance/coupons/:id/deactivate`
    - All endpoints role-gated to `finance_admin`/`super_admin`
    - _Requirements: 9.1–9.8, 14.5_

  - [ ] 6.5 Implement system health endpoints
    - Add `GET /api/admin/system/health` — ping MongoDB, Redis, BullMQ queues, external APIs (Gemini, Razorpay, Daily.co, Cloudinary, SMTP); return component status map
    - Add `GET /api/admin/system/queues` and `GET /api/admin/system/queues/:name/failed`
    - Add `POST /api/admin/system/queues/:name/retry/:jobId` — log to `AuditLog`
    - Add `GET /api/admin/system/logs` — return last 500 Winston log lines with PII masking applied via `maskPII` utility; filterable by level and keyword
    - Add `GET /api/admin/system/version`
    - _Requirements: 10.1–10.11, 14.6_

  - [ ] 6.6 Implement audit log endpoints
    - Add `GET /api/admin/audit` — paginated, filterable by action, resource, adminId, date range, IP; role-gated to `super_admin`
    - Add `GET /api/admin/audit/export` — CSV export; log the export action itself to `AuditLog`
    - Add `GET /api/admin/audit/sensitive-access`, `GET /api/admin/audit/failed-logins`, `GET /api/admin/audit/suspicious-activity`
    - _Requirements: 11.1–11.10, 14.7_

  - [ ]* 6.7 Write property test for AuditLog append-only enforcement — Property 12
    - **Property 12: AuditLog records are append-only**
    - **Validates: Requirements 11.8**
    - Use `fast-check` over AuditLog record objects; assert that any attempt to call update or delete on the model returns an error and the record fields remain unchanged

  - [ ] 6.8 Register all remaining routes (bookings, moderation, finance, system, audit) in `adminRoutes.js`
    - _Requirements: 14.1–14.7_

- [ ] 7. Checkpoint — Backend complete
  - Ensure all admin API routes are mounted, middleware chain is applied, and all unit/property tests pass. Ask the user if questions arise.

- [ ] 8. Implement frontend admin route group shell
  - [ ] 8.1 Create `AdminAuthGuard` component
    - Create `frontend/app/admin/components/AdminAuthGuard.tsx`
    - Read JWT, decode role field; redirect to `/login` if no JWT; redirect to `/unauthorized` if role not in admin set; redirect to `/admin/setup-2fa` if `twoFactorEnabled` is false
    - _Requirements: 13.2_

  - [ ] 8.2 Create `AdminLayout` and `AdminSidebar`
    - Create `frontend/app/admin/layout.tsx` wrapping `AdminAuthGuard`
    - Render environment badge (color-coded from `NODE_ENV`), `AdminSidebar`, and `AdminNotificationTray` slot
    - Create `frontend/app/admin/components/AdminSidebar.tsx` — role-aware nav using `RoleGuard` per section; show unread alert count badges; highlight active section
    - _Requirements: 10.10, 13.1, 13.4_

  - [ ] 8.3 Create `RoleGuard` component
    - Create `frontend/app/admin/components/RoleGuard.tsx`
    - Accept `requiredRoles: string[]` prop; render children only if current operator role is included; hide entirely (not disable) if not
    - _Requirements: 13.3, 12.6_

  - [ ] 8.4 Create shared admin component library
    - Create `frontend/app/admin/components/AdminTable.tsx` — accepts `columns`, `data`, `filters`, `pagination`, `rowActions`; implements keyboard navigation (arrow keys for rows, enter for action); renders `SkeletonPanel` while loading and `ErrorPanel` on error
    - Create `frontend/app/admin/components/ConfirmDialog.tsx` — two-step destructive action dialog; reason field (min 10 chars) gates confirm button; optional CONFIRM phrase requirement; disables button + shows spinner on submit
    - Create `frontend/app/admin/components/FilterChips.tsx` — renders active filters as removable chips
    - Create `frontend/app/admin/components/SignedDocViewer.tsx` — fetches signed URL on demand (never on page load); renders in iframe; never stores URL in state beyond the fetch
    - Create `frontend/app/admin/components/StatusPill.tsx`, `SLABadge.tsx`, `MetricTile.tsx`, `SkeletonPanel.tsx`, `ErrorPanel.tsx`, `AuditLogTable.tsx`
    - _Requirements: 12.1–12.10, 13.7, 13.9_

- [ ] 9. Implement frontend admin section pages
  - [ ] 9.1 Implement Overview dashboard page
    - Create `frontend/app/admin/page.tsx`
    - Render platform health status bar, 16 `MetricTile` components with 7-day sparklines, pending action alerts (verification queue depth, moderation queue depth, unresolved crisis flags), recent activity feed, quick nav shortcuts
    - Use SWR with 60-second polling on `/api/admin/stats` and `/api/admin/recent-activity`
    - Role-scoped metric visibility via `RoleGuard`
    - _Requirements: 2.1–2.8_

  - [ ] 9.2 Implement Doctor Verification pages
    - Create `frontend/app/admin/doctors/page.tsx` — verification queue list using `AdminTable`; SLA breach `SLABadge` per row; bulk-assign control; 120-second SWR polling
    - Create `frontend/app/admin/doctors/[id]/page.tsx` — full detail view: per-layer action controls with notes field, `SignedDocViewer` for documents, profile completeness checklist, verification history timeline, registration expiry alert
    - _Requirements: 3.1–3.11_

  - [ ] 9.3 Implement User Management pages
    - Create `frontend/app/admin/users/page.tsx` — search interface (name/email/phone/ID), paginated `AdminTable`
    - Create `frontend/app/admin/users/[id]/page.tsx` — admin profile view with all permitted fields, support action buttons (each using `ConfirmDialog`), trust and safety notes panel (role-gated), booking history summary, feature flags panel (super_admin only)
    - _Requirements: 4.1–4.10_

  - [ ] 9.4 Implement Bookings and Sessions pages
    - Create `frontend/app/admin/bookings/page.tsx` — filterable booking list with `FilterChips`, in-progress session panel, no-show stats panel
    - Create `frontend/app/admin/bookings/[id]/page.tsx` — full booking detail, admin action buttons (cancel, no-show, refund, resend), payment transaction trail, session summary availability indicator
    - _Requirements: 5.1–5.9_

  - [ ] 9.5 Implement Community Moderation page
    - Create `frontend/app/admin/moderation/page.tsx`
    - Severity-sorted queue using `AdminTable` with severity tier color coding; content action buttons per row; warn-user and forum-ban actions via `ConfirmDialog`; moderation log panel; community health summary panel; 30-second SWR polling
    - _Requirements: 6.1–6.10_

  - [ ] 9.6 Implement AI Operations page
    - Create `frontend/app/admin/ai/page.tsx`
    - AI metrics panel (latency, model distribution, failure rate); crisis flag operations panel (anonymized); summary generation queue health; prompt safety monitoring panel; model health status panel; daily usage summary
    - _Requirements: 7.1–7.7_

  - [ ] 9.7 Implement Notifications Operations page
    - Create `frontend/app/admin/notifications/page.tsx`
    - Notification overview metrics; email delivery status panel (anonymized); WhatsApp delivery panel (role-gated); reminder queue panel; failure and retry panel; notification preference compliance summary
    - _Requirements: 8.1–8.7_

  - [ ] 9.8 Implement Revenue and Finance page
    - Create `frontend/app/admin/finance/page.tsx`
    - Revenue summary panel; booking revenue breakdown with CSV export; payout status panel with process payout action (shows masked bank details via `ConfirmDialog`); refunds panel; finance audit log; coupon management panel
    - Role-gated to `finance_admin`/`super_admin` via `RoleGuard`
    - _Requirements: 9.1–9.8_

  - [ ] 9.9 Implement System Health page
    - Create `frontend/app/admin/system/page.tsx`
    - Component health overview (all 13 components); API health panel; worker health panel; database status panel; queue status panel with failed jobs list and retry action; deployment version panel; error rate panel; uptime panel; log access panel (PII-masked); 30-second SWR polling
    - _Requirements: 10.1–10.11_

  - [ ] 9.10 Implement Audit Logs page
    - Create `frontend/app/admin/audit/page.tsx`
    - `AuditLogTable` with filters (action, resource, adminId, date range, IP); sensitive data access log panel; failed login spike panel; suspicious activity flags panel; doctor verification changes log; moderation actions log; CSV export button (super_admin only)
    - On-demand fetch only (no polling)
    - _Requirements: 11.1–11.10_

- [ ] 10. Implement real-time features
  - [ ] 10.1 Implement `AdminNotificationTray` component
    - Create `frontend/app/admin/components/AdminNotificationTray.tsx`
    - Open SSE connection to `/api/admin/alerts/stream` on mount; close on unmount
    - Maintain a list of the last 10 alerts in local state; show unread count badge
    - Render dropdown with alert items; mark all as read on open
    - _Requirements: 13.8_

  - [ ] 10.2 Wire SSE push calls into moderation and system health controllers
    - In the moderation `action` handler: call `pushAdminAlert` when a post is escalated or classified as critical
    - In the system health controller: call `pushAdminAlert` when any component transitions from healthy to degraded/down
    - _Requirements: 2.4, 6.7, 10.11_

- [ ] 11. Implement inactivity deactivation logic
  - [ ] 11.1 Add admin account inactivity check to cron jobs
    - In `backend/utils/cronJobs.js`, add a daily cron that queries `User` for admin-role accounts where `lastActiveAt` is more than 90 days ago, sets `isActive: false`, and creates an `AuditLog` entry for each deactivation
    - _Requirements: 1.10_

  - [ ]* 11.2 Write property test for inactivity deactivation classifier — Property 13
    - **Property 13: Inactive admin account deactivation is correctly classified**
    - **Validates: Requirements 1.10**
    - Use `fast-check` `fc.date` over `lastActiveAt` values; assert `shouldDeactivate` returns `true` when > 90 days ago and `false` otherwise, with no off-by-one at the 90-day boundary

- [ ] 12. Implement permission resolver and write remaining property tests
  - [ ] 12.1 Implement `ADMIN_PERMISSIONS` resolver module
    - Create `backend/utils/adminPermissions.js` exporting the `ADMIN_PERMISSIONS` map and a `hasPermission(role, permission)` function
    - Include backward-compat normalization for `admin` and `developer` roles
    - _Requirements: 1.1–1.7_

  - [ ]* 12.2 Write property test for permission resolver completeness — Property 1
    - **Property 1: Role permission resolver is complete and non-overlapping**
    - **Validates: Requirements 1.1–1.7**
    - Use `fast-check` `fc.constantFrom` over all six admin role values; assert returned permission set exactly matches the defined set for that role with no extras and no omissions

  - [ ]* 12.3 Write property test for AI failure rate alert threshold — Property 9
    - **Property 9: AI failure rate alert threshold is correctly applied**
    - **Validates: Requirements 7.5**
    - Use `fast-check` `fc.float` over rate values 0–1; assert `classifyAIFailureRate` returns `critical` when rate > 0.05 and `normal` when rate <= 0.05, with no false positives at the boundary

- [ ] 13. Write integration tests for middleware chains and side effects
  - [ ]* 13.1 Write integration tests for `requireAdminRole` middleware chain
    - For each of the six admin roles, test 1–3 representative restricted endpoints; assert correct 403 responses for unauthorized roles and 200 for authorized roles
    - _Requirements: 1.8, 14.1_

  - [ ]* 13.2 Write integration test for suspension side effects
    - Assert that `POST /api/admin/users/:id/suspend` increments `tokenVersion` by 1 AND creates an `AuditLog` entry in the same request
    - _Requirements: 4.6, 11.2_

  - [ ]* 13.3 Write integration test for verification layer update side effects
    - Assert that `PUT /api/admin/doctors/:id/verification-layer` creates a `DoctorVerificationEvent` record and an `AuditLog` entry
    - _Requirements: 3.4, 3.8, 11.2_

  - [ ]* 13.4 Write integration test for payout processing role gate and audit
    - Assert that `POST /api/admin/finance/payouts/:doctorId/process` requires `finance_admin` or `super_admin` role and creates an `AuditLog` entry
    - _Requirements: 9.4, 14.5_

  - [ ]* 13.5 Write integration test for SSE alert stream delivery
    - Assert that `GET /api/admin/alerts/stream` returns `Content-Type: text/event-stream` and delivers a pushed event when `pushAdminAlert` is called
    - _Requirements: 13.8_

- [ ] 14. Final checkpoint — Ensure all tests pass
  - Ensure all property tests, unit tests, and integration tests pass. Verify that no admin endpoint is reachable without the full `protect` → `requireAdminRole` middleware chain. Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Do NOT touch: user-facing routes, core chat logic, onboarding logic, auth implementation, doctor public profile UI, or deployment infrastructure
- Property tests use `fast-check` with a minimum of 100 iterations per property
- Each property test file must include a comment: `// Feature: mindguard-admin-console, Property N: [property text]`
- The existing `adminController.js` functions (`getAdminStats`, `getDoctorVerificationDetail`, `updateDoctorVerificationLayer`) are extended in-place rather than replaced
