# Design Document — MindGuard Admin and Developer Console

## Overview

The MindGuard Admin and Developer Console is the internal operations layer of the MindGuard AI / MindGuard Care platform. It is a separate, role-gated web application that gives six operator roles structured access to platform management functions across fourteen functional areas.

This document covers the technical design for the console layer only. It builds on the production architecture (Prompt 1), performance blueprint (Prompt 2), security and scale blueprint (Prompt 3), and page redesign architecture (Prompt 4). It does not modify any prior document, does not touch user-facing routes, core chat logic, onboarding, auth implementation, doctor public profile UI, deployment infrastructure, or testing plans.

### Design Goals

- Role isolation: no operator can access data or actions outside their defined scope
- Audit completeness: every sensitive action is logged automatically, without relying on manual logging calls in controllers
- Privacy by default: raw mental health data (journals, chat content, mood logs, assessment responses) is never surfaced in the console
- Operational efficiency: dense, keyboard-navigable interfaces with real-time refresh for time-sensitive queues
- Security depth: admin endpoints are protected by a two-layer middleware chain (JWT + role check), with 2FA enforced for all admin accounts

---

## Architecture

### High-Level System Architecture

The admin console is a Next.js route group (`/admin/*`) served by the existing frontend application, backed by a dedicated set of Express API endpoints under `/api/admin/*`. It shares the same MongoDB Atlas database and Redis instance as the main application but accesses data through admin-scoped controllers that enforce role-based projections and audit logging.

```mermaid
graph TD
    subgraph Frontend [Next.js Frontend]
        AG[AdminAuthGuard] --> AL[AdminLayout]
        AL --> RG[RoleGuard]
        RG --> Pages[Admin Section Pages]
        Pages --> SWR[SWR / React Query]
        AL --> NT[Notification Tray - SSE]
    end

    subgraph Backend [Express API]
        MW[protect middleware] --> RA[requireAdminRole middleware]
        RA --> AC[Admin Controllers]
        AC --> AL2[AuditLog middleware - automatic]
        AC --> DB[(MongoDB Atlas)]
        AC --> RD[(Redis)]
    end

    SWR -->|/api/admin/*| MW
    NT -->|/api/admin/alerts/stream - SSE| MW
```

### Request Flow for a Destructive Admin Action

```mermaid
sequenceDiagram
    participant Op as Operator Browser
    participant FE as Next.js Frontend
    participant MW as protect + requireAdminRole
    participant Ctrl as Admin Controller
    participant DB as MongoDB
    participant AL as AuditLog

    Op->>FE: Click "Suspend User"
    FE->>Op: ConfirmDialog (action summary + CONFIRM phrase)
    Op->>FE: Types CONFIRM, submits
    FE->>MW: POST /api/admin/users/:id/suspend {reason}
    MW->>MW: Verify JWT + tokenVersion
    MW->>MW: Check role in [super_admin, support_admin]
    MW->>Ctrl: Pass request
    Ctrl->>DB: Update user.isSuspended, increment tokenVersion
    Ctrl->>AL: Create AuditLog entry (automatic via middleware)
    Ctrl->>FE: 200 OK
    FE->>Op: Optimistic UI update + success toast
```

### Environment Separation

The console header always displays the current environment (development / staging / production) using a color-coded badge derived from `NODE_ENV`. Developer_Ops role is blocked from production admin APIs unless explicitly granted production read access by a Super_Admin.

---

## Components and Interfaces

### Frontend Component Hierarchy

```
/admin
├── layout.tsx                    ← AdminLayout (sidebar, env indicator, notification tray)
│   ├── AdminAuthGuard            ← Redirects to /login or /unauthorized
│   ├── AdminSidebar              ← Role-aware nav with alert badges
│   └── AdminNotificationTray     ← SSE-driven real-time alerts
│
├── page.tsx                      ← Overview dashboard
├── doctors/
│   ├── page.tsx                  ← Verification queue list
│   └── [id]/page.tsx             ← Doctor verification detail
├── users/
│   ├── page.tsx                  ← User search and list
│   └── [id]/page.tsx             ← User admin profile
├── bookings/
│   ├── page.tsx                  ← Booking operations list
│   └── [id]/page.tsx             ← Booking detail
├── moderation/
│   └── page.tsx                  ← Moderation queue
├── ai/
│   └── page.tsx                  ← AI operations panel
├── notifications/
│   └── page.tsx                  ← Notification delivery ops
├── finance/
│   └── page.tsx                  ← Revenue, payouts, refunds
├── system/
│   └── page.tsx                  ← System health / developer console
└── audit/
    └── page.tsx                  ← Audit and security logs
```

### Shared Component Library (admin-specific)

| Component | Purpose |
|---|---|
| `AdminAuthGuard` | Wraps all `/admin` routes; checks JWT + admin role; redirects on failure |
| `RoleGuard` | Accepts `requiredRoles: AdminRole[]`; renders children only if current role matches |
| `AdminTable` | Shared table for all list views; accepts columns, data, filters, pagination, row actions |
| `ConfirmDialog` | Two-step destructive action dialog; accepts action label, consequences, optional CONFIRM phrase |
| `FilterChips` | Displays active filters as removable chips above list views |
| `SignedDocViewer` | Fetches a signed URL on demand and renders the document in an iframe; never stores the URL |
| `SLABadge` | Displays amber/red SLA breach indicator based on elapsed hours |
| `StatusPill` | Consistent status badge with color mapping for verification, booking, moderation statuses |
| `AuditLogTable` | Specialized table for audit log with PII-masked display |
| `MetricTile` | KPI tile with value, label, sparkline, and trend indicator |
| `SkeletonPanel` | Loading skeleton for all data panels |
| `ErrorPanel` | Error state with retry action for failed fetches |

### AdminAuthGuard Logic

```
1. Read JWT from localStorage / cookie
2. If no JWT → redirect to /login
3. Decode JWT, check role field
4. If role not in [super_admin, verification_admin, support_admin,
   moderation_admin, finance_admin, developer_ops] → redirect to /unauthorized
5. If 2FA not enabled on account → redirect to /admin/setup-2fa
6. Render children
```

### RoleGuard Usage Pattern

```tsx
// Only Finance_Admin and Super_Admin see the payout panel
<RoleGuard requiredRoles={['finance_admin', 'super_admin']}>
  <PayoutPanel />
</RoleGuard>
```

### AdminSidebar Navigation Structure

Each nav item is wrapped in a `RoleGuard`. Items the current operator cannot access are hidden entirely (not disabled).

| Section | Allowed Roles |
|---|---|
| Overview | All |
| Doctor Verification | super_admin, verification_admin |
| User Management | super_admin, support_admin |
| Bookings & Sessions | super_admin, support_admin, finance_admin |
| Community Moderation | super_admin, moderation_admin |
| AI Operations | super_admin, developer_ops |
| Notifications | super_admin, support_admin, developer_ops |
| Revenue & Finance | super_admin, finance_admin |
| System Health | super_admin, developer_ops |
| Audit Logs | super_admin |

### Data Refresh Strategy (SWR / React Query)

| Panel | Refresh Interval | Strategy |
|---|---|---|
| Overview metrics | 60 seconds | SWR polling |
| System health | 30 seconds | SWR polling |
| Moderation queue | 30 seconds | SWR polling |
| Verification queue | 120 seconds | SWR polling |
| Crisis flags | 30 seconds | SWR polling |
| Audit logs | On demand | Manual refetch only |
| Notification delivery | 60 seconds | SWR polling |
| Finance summary | 120 seconds | SWR polling |

Real-time critical alerts (critical moderation escalations, system health degradation, SLA breach warnings) are pushed via Server-Sent Events to the `AdminNotificationTray` — these do not rely on polling.

---

## Data Models

### Extended AuditLog Model

The existing `AuditLog` model is extended with additional fields required by the console:

```js
{
  // Existing fields
  userId: ObjectId,          // affected user (if applicable)
  action: String,            // e.g. 'suspend_user', 'verify_doctor_identity'
  resource: String,          // e.g. 'user', 'doctor', 'booking'
  resourceId: String,
  ipAddress: String,
  userAgent: String,
  metadata: Mixed,

  // New fields
  adminId: ObjectId,         // the acting admin's User._id
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical'],
    default: 'info'
  },
  affectedResourceType: {
    type: String,
    enum: ['user', 'doctor', 'booking', 'forum_post', 'payout', 'coupon', 'system']
  },
  affectedResourceId: String,
  notes: String,             // reason provided by admin at time of action
  environment: {
    type: String,
    enum: ['development', 'staging', 'production']
  }
}
```

Indexes to add:
```js
auditLogSchema.index({ adminId: 1, createdAt: -1 });
auditLogSchema.index({ affectedResourceType: 1, createdAt: -1 });
auditLogSchema.index({ severity: 1, createdAt: -1 });
auditLogSchema.index({ environment: 1, createdAt: -1 });
```

Append-only enforcement: no `PUT`, `PATCH`, or `DELETE` routes exist for `/api/admin/audit`. The Mongoose model has no pre-update hooks that would allow modification. A middleware guard on the AuditLog model rejects any `findByIdAndUpdate` or `deleteOne` call originating from admin routes.

### DoctorVerificationEvent Model (new)

A separate collection to power the verification history timeline, rather than embedding in the Doctor document (avoids unbounded array growth):

```js
{
  doctorId: ObjectId,        // ref: Doctor
  layer: {
    type: String,
    enum: ['identity', 'credential', 'platform']
  },
  fromStatus: String,
  toStatus: String,
  adminId: ObjectId,         // ref: User (the acting admin)
  adminDisplayName: String,  // denormalized for display without join
  notes: String,
  ipAddress: String,
  timestamp: Date
}

// Indexes
{ doctorId: 1, timestamp: -1 }
{ adminId: 1, timestamp: -1 }
```

### UserAdminNote Model (new)

```js
{
  userId: ObjectId,          // ref: User (the subject)
  authorAdminId: ObjectId,   // ref: User (the admin who wrote the note)
  authorDisplayName: String, // denormalized
  noteContent: String,       // max 2000 chars
  createdAt: Date,
  updatedAt: Date
}

// Indexes
{ userId: 1, createdAt: -1 }
```

Read access: Support_Admin and Super_Admin only (enforced by `requireAdminRole(['support_admin', 'super_admin'])` on the endpoint).

### AdminRole Enum

The six operator roles are stored as values on the existing `User.role` field. The current enum is extended:

```js
role: {
  type: String,
  enum: [
    'patient', 'doctor',                          // existing
    'admin',                                       // existing (maps to super_admin)
    'developer',                                   // existing (maps to developer_ops)
    'super_admin',
    'verification_admin',
    'support_admin',
    'moderation_admin',
    'finance_admin',
    'developer_ops'
  ],
  default: 'patient'
}
```

For backward compatibility, `admin` is treated as `super_admin` and `developer` as `developer_ops` in the permission resolver.

### Permission Map

```js
const ADMIN_PERMISSIONS = {
  super_admin: ['*'],  // all sections
  verification_admin: [
    'doctors:read', 'doctors:write',
    'audit:verification:read'
  ],
  support_admin: [
    'users:read', 'users:write',
    'bookings:read', 'bookings:write',
    'notifications:read',
    'overview:read'
  ],
  moderation_admin: [
    'moderation:read', 'moderation:write',
    'audit:moderation:read',
    'overview:read'
  ],
  finance_admin: [
    'finance:read', 'finance:write',
    'bookings:read',
    'audit:finance:read',
    'overview:read'
  ],
  developer_ops: [
    'system:read', 'system:queues:write',
    'ai:read',
    'notifications:read',
    'overview:read'
  ]
};
```

### Payout Ledger (existing, referenced)

The `Doctor.payoutLedger` sub-document already contains all required fields:
- `totalGross`, `totalNet`, `totalCommission`
- `pendingPayout`, `completedPayout`
- `lastPayoutDate`, `lastPayoutAmount`

The finance section reads these fields directly. No new model is needed.

---

## API Endpoint Design

All admin endpoints follow this pattern:
- Path prefix: `/api/admin/`
- Middleware chain: `protect` → `requireAdminRole([...allowedRoles])`
- Response shape: `{ success: boolean, data: {...}, meta?: { page, total, totalPages } }`
- Rate limit: 60 requests/minute per admin account (separate from user-facing limits)

### requireAdminRole Middleware

```js
const requireAdminRole = (allowedRoles) => (req, res, next) => {
  const role = req.user?.role;
  // backward compat: 'admin' → 'super_admin', 'developer' → 'developer_ops'
  const normalizedRole = role === 'admin' ? 'super_admin'
    : role === 'developer' ? 'developer_ops'
    : role;

  if (!allowedRoles.includes(normalizedRole) && normalizedRole !== 'super_admin') {
    return res.status(403).json({
      success: false,
      message: 'Access restricted. You do not have permission for this section.'
      // Never reveal what the restricted data contains
    });
  }
  req.adminRole = normalizedRole;
  next();
};
```

### Automatic Audit Logging Middleware

Rather than manual `logAdminAction` calls in each controller, a post-response middleware intercepts all `/api/admin/*` responses and creates AuditLog entries for mutating operations:

```js
// Applied after route handlers via res.on('finish')
const autoAuditLog = (req, res, next) => {
  res.on('finish', async () => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && res.statusCode < 400) {
      await AuditLog.create({
        adminId: req.user?._id,
        userId: req.params?.userId || req.body?.userId,
        action: deriveAction(req),   // maps method + path to action string
        affectedResourceType: deriveResourceType(req.path),
        affectedResourceId: req.params?.id || req.params?.doctorId,
        notes: req.body?.reason || req.body?.notes || '',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        severity: deriveSeverity(req),
        environment: process.env.NODE_ENV
      });
    }
  });
  next();
};
```

### Endpoint Groups

**Overview / Stats**
```
GET  /api/admin/stats                    → platform overview (all 16 metrics)
GET  /api/admin/stats/ai                 → AI operations metrics
GET  /api/admin/stats/notifications      → notification delivery metrics
GET  /api/admin/stats/revenue            → revenue summary [finance_admin, super_admin]
GET  /api/admin/stats/system             → system health snapshot [developer_ops, super_admin]
GET  /api/admin/recent-activity          → last 10 events feed
GET  /api/admin/alerts/stream            → SSE stream for real-time alerts
```

**Doctor Verification**
```
GET  /api/admin/doctors/verification-queue          → paginated pending/under_review list
GET  /api/admin/doctors/:id/verification            → full detail + history + completeness
PUT  /api/admin/doctors/:id/verification-layer      → update single layer status
GET  /api/admin/doctors/:id/documents/:docType      → generate signed URL (15-min TTL)
POST /api/admin/doctors/bulk-assign                 → bulk assign to reviewer
```

**User Management**
```
GET  /api/admin/users                               → search + paginated list
GET  /api/admin/users/:id                           → admin profile view (no raw health data)
POST /api/admin/users/:id/suspend                   → suspend + increment tokenVersion
POST /api/admin/users/:id/unsuspend                 → unsuspend
POST /api/admin/users/:id/reset-password            → trigger password reset email
POST /api/admin/users/:id/verify-email              → manually verify email
POST /api/admin/users/:id/verify-phone              → manually verify phone
GET  /api/admin/users/:id/notes                     → trust & safety notes [support, super]
POST /api/admin/users/:id/notes                     → add note [support, super]
PUT  /api/admin/users/:id/feature-flags             → toggle feature flags [super_admin]
```

**Booking Operations**
```
GET  /api/admin/bookings                            → filterable booking list
GET  /api/admin/bookings/:id                        → booking detail
POST /api/admin/bookings/:id/cancel                 → cancel + notify both parties
POST /api/admin/bookings/:id/mark-no-show           → mark no-show
POST /api/admin/bookings/:id/resend-confirmation    → resend notification
GET  /api/admin/bookings/in-progress                → live session visibility panel
GET  /api/admin/bookings/no-show-stats              → no-show counts per doctor/user
```

**Community Moderation**
```
GET  /api/admin/moderation/queue                    → severity-sorted moderation queue
PUT  /api/admin/moderation/:postId/action           → approve/remove/escalate
POST /api/admin/moderation/:postId/warn-user        → send warning notification
POST /api/admin/moderation/:userId/forum-ban        → 7-day posting ban
GET  /api/admin/moderation/log                      → moderation action history
```

**Finance**
```
GET  /api/admin/finance/revenue                     → revenue summary + breakdown
GET  /api/admin/finance/payouts                     → doctors with pending payouts
POST /api/admin/finance/payouts/:doctorId/process   → initiate payout
POST /api/admin/finance/refunds/:bookingId          → initiate refund
GET  /api/admin/finance/audit-log                   → financial audit log
GET  /api/admin/finance/coupons                     → coupon list
POST /api/admin/finance/coupons                     → create coupon
PUT  /api/admin/finance/coupons/:id/deactivate      → deactivate coupon
```

**System Health**
```
GET  /api/admin/system/health                       → full component health snapshot
GET  /api/admin/system/queues                       → BullMQ queue status
GET  /api/admin/system/queues/:name/failed          → failed jobs list
POST /api/admin/system/queues/:name/retry/:jobId    → manual retry
GET  /api/admin/system/logs                         → last 500 log lines (PII masked)
GET  /api/admin/system/version                      → deployment version info
```

**Audit**
```
GET  /api/admin/audit                               → paginated AuditLog viewer [super_admin]
GET  /api/admin/audit/export                        → CSV export [super_admin]
GET  /api/admin/audit/sensitive-access              → sensitive data access log [super_admin]
GET  /api/admin/audit/failed-logins                 → failed login spike panel [super_admin]
GET  /api/admin/audit/suspicious-activity           → anomaly flags [super_admin]
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Role permission resolver is complete and non-overlapping

*For any* valid admin role value, the permission resolver SHALL return exactly the permission set defined for that role — no permissions from other roles shall be included, and no defined permissions for that role shall be missing.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7**

### Property 2: Unauthorized role access always returns 403

*For any* (role, endpoint) pair where the role's permission set does not include the required permission for that endpoint, the `requireAdminRole` middleware SHALL return HTTP 403 — never 200, 401, or 404.

**Validates: Requirements 1.8, 14.1**

### Property 3: Verification state machine is deterministic

*For any* combination of (identityStatus, credentialStatus, platformReviewed) values, the computed overall `verificationStatus` SHALL match exactly one expected output per the state machine rules: `rejected` if any layer is rejected, `approved` if all layers are verified and platform is reviewed, `under_review` if at least one layer is verified but not all, `pending` otherwise.

**Validates: Requirements 3.7**

### Property 4: SLA breach classifier is monotonically correct

*For any* submission timestamp, the SLA breach classifier SHALL return `none` when elapsed hours < 36, `amber` when elapsed hours >= 36 and < 48, and `red` when elapsed hours >= 48 — with no overlap between tiers.

**Validates: Requirements 3.2**

### Property 5: User suspension always increments tokenVersion

*For any* user account, executing the suspend action SHALL result in the user's `tokenVersion` being incremented by exactly 1 compared to its value before the action.

**Validates: Requirements 4.6**

### Property 6: Admin user profile response never contains prohibited fields

*For any* user ID, the `GET /api/admin/users/:id` response SHALL never contain the fields: `journalEntries`, `chatMessages`, `moodLogs`, `assessmentResponses`, `emergencyContact.phone`, or any raw mental health data records.

**Validates: Requirements 4.3**

### Property 7: Moderation queue sort order is stable and correct

*For any* list of moderation queue items with mixed severity tiers and report counts, the sorted result SHALL have all `critical` items before all `high` items before all `standard` items, and within each tier, items with higher `reportCount` SHALL appear before items with lower `reportCount`.

**Validates: Requirements 6.1**

### Property 8: Critical post classification triggers immediate hiding

*For any* forum post classified as `critical` severity, its `moderationStatus` SHALL be set to `auto_hidden` before any response is returned to the client — never remaining `visible` after a critical classification.

**Validates: Requirements 6.7**

### Property 9: AI failure rate alert threshold is correctly applied

*For any* failure rate value computed over a 15-minute window, the alert trigger function SHALL return `critical` when the rate exceeds 5% and `normal` when the rate is 5% or below — with no false positives or false negatives at the boundary.

**Validates: Requirements 7.5**

### Property 10: Bank account masking preserves only last 4 digits

*For any* bank account number string of length >= 4, the masking function SHALL return a string where all characters except the last 4 are replaced, and the last 4 characters are preserved exactly.

**Validates: Requirements 9.4, 14.12**

### Property 11: PII masking produces correct output format

*For any* email address string, the PII masking function SHALL return a string matching the pattern `[first 2 chars]***@[domain]`. *For any* phone number string, the masking function SHALL return a string matching the pattern `+91-XXXXX-[last 4 digits]`.

**Validates: Requirements 14.12**

### Property 12: AuditLog records are append-only

*For any* AuditLog record, any attempt to update or delete it via the admin API SHALL return an error response — the record's fields SHALL remain unchanged after any such attempt.

**Validates: Requirements 11.8**

### Property 13: Inactive admin account deactivation is correctly classified

*For any* admin account, the inactivity deactivation check SHALL return `true` (should deactivate) when `lastActiveAt` is more than 90 days before the current date, and `false` otherwise — with no off-by-one errors at the 90-day boundary.

**Validates: Requirements 1.10**

---

## Error Handling

### API Error Response Shape

All admin API errors follow a consistent shape:

```json
{
  "success": false,
  "message": "Human-readable error description",
  "code": "ERROR_CODE",
  "field": "fieldName (for validation errors)"
}
```

### Error Categories and Handling

| Scenario | HTTP Status | Behavior |
|---|---|---|
| No JWT / expired JWT | 401 | Redirect to /login |
| Valid JWT, wrong role | 403 | Show role-restricted message; never reveal restricted data |
| Resource not found | 404 | Return 404 with resource type in message |
| Validation error (empty reason) | 400 | Return field-level error; disable confirm button on frontend |
| Destructive action on non-existent record | 404 | Return 404; do not create AuditLog entry |
| Database error | 500 | Return generic error; log full error server-side via Winston |
| Signed URL generation failure | 502 | Return 502 with retry instruction; do not expose Cloudinary error |
| BullMQ retry failure | 500 | Return error; log to dead letter queue |
| Rate limit exceeded (60 req/min) | 429 | Return 429 with retry-after header |

### Frontend Error States

Every data panel implements three states:
1. Loading: `SkeletonPanel` component
2. Error: `ErrorPanel` with retry button that re-triggers the SWR fetch
3. Empty: Empty state illustration with contextual message (e.g., "No pending verifications")

Optimistic UI updates (moderation actions, verification layer updates) revert to server state on API failure and display an inline error toast — never leaving the UI in an inconsistent state.

### Destructive Action Validation

The `ConfirmDialog` component enforces:
- Reason field must contain >= 10 characters before the confirm button is enabled
- For highest-sensitivity actions (bulk export, payout processing), the operator must type the affected record ID or the word `CONFIRM`
- On submission, the confirm button is disabled and shows a loading spinner to prevent double-submission

---

## Testing Strategy

This feature involves a mix of pure business logic functions (permission resolver, state machine, masking utilities, SLA classifier) and side-effect-heavy operations (API endpoints, audit logging, database mutations). The testing approach uses property-based tests for the pure logic layer and example-based integration tests for the API and side-effect layer.

### Property-Based Testing

The property-based tests target the pure functions identified in the correctness properties above. The recommended library is **fast-check** (TypeScript/JavaScript), configured with a minimum of 100 iterations per property.

Each property test is tagged with a comment referencing the design property:
```
// Feature: mindguard-admin-console, Property N: [property text]
```

Properties to implement as property-based tests:
- Property 1: Role permission resolver completeness (fast-check `fc.constantFrom` over role enum)
- Property 2: Unauthorized access returns 403 (fast-check over role × endpoint pairs)
- Property 3: Verification state machine determinism (fast-check over layer status combinations)
- Property 4: SLA breach classifier monotonicity (fast-check `fc.integer` over elapsed hours)
- Property 5: Suspension increments tokenVersion (fast-check over user objects)
- Property 7: Moderation queue sort correctness (fast-check over arrays of queue items)
- Property 9: AI failure rate alert threshold (fast-check `fc.float` over rate values)
- Property 10: Bank account masking (fast-check `fc.string` over account number strings)
- Property 11: PII masking format (fast-check over email and phone string generators)
- Property 12: AuditLog append-only enforcement (fast-check over AuditLog record objects)
- Property 13: Inactive account deactivation classifier (fast-check `fc.date` over lastActiveAt values)

### Example-Based Unit Tests

For behaviors that are specific rather than universal:
- `GET /api/admin/users/:id` response never contains prohibited fields (Property 6)
- `GET /api/admin/stats` response contains all 16 required metric fields
- Signed URL generation returns a URL with 15-minute TTL and not a raw Cloudinary URL
- AuditLog entry is created for each listed action type (one test per action)
- Critical post classification sets `moderationStatus` to `auto_hidden` (Property 8 — specific state transition)

### Integration Tests

For API endpoint behavior with real middleware chains:
- `requireAdminRole` middleware correctly blocks each role from each restricted endpoint (1-3 examples per role)
- Suspension endpoint increments `tokenVersion` and creates AuditLog entry in the same request
- Verification layer update triggers `DoctorVerificationEvent` creation
- Payout processing endpoint requires Finance_Admin role and logs to AuditLog
- SSE alert stream delivers events to connected clients

### What Is Not Tested with PBT

- UI rendering and layout (AdminTable, ConfirmDialog, RoleGuard rendering) — use snapshot tests
- SWR polling interval configuration — use smoke tests
- Cloudinary signed URL generation — use integration tests with mocked Cloudinary client
- BullMQ queue retry behavior — use integration tests with mocked BullMQ
