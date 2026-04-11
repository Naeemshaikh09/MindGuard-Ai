# MindGuard — Worker, Queue & Background Job Architecture Blueprint

> Scope: async processing design only. No code generation. No schema rewrites. No API redesign.
> This document becomes the async processing foundation for implementation.

---

## Part 1 — Why Workers Must Be Separate from the API Process

### The Current Problem

`server.js` calls `startAllCronJobs()` immediately after the HTTP server starts. This means every cron — weekly reports, relapse detection, forum AI screening, subscription expiry, backups, session reminders — runs inside the same Node.js process that handles user HTTP requests.

This creates several real risks:

- A heavy cron (e.g. weekly report iterating 200 users with Gemini calls) competes for the event loop with live API requests. Even with `setImmediate` yielding, the process is still under memory and CPU pressure.
- If the API process crashes or is restarted (deploy, OOM kill, PM2 restart), all in-flight cron work is lost silently. There is no record of what was mid-execution.
- Cron schedules are tied to a single process. If you run two API replicas (horizontal scaling), both will fire the same cron at the same time — double-sending emails, double-processing subscriptions, double-running backups.
- There is no retry mechanism. If `generateWeeklyReport` throws for a user, that user never gets their report. The error is swallowed and the job never re-queues.
- There is no visibility. You cannot see "how many jobs are pending", "which jobs failed last night", or "is the weekly report still running" without digging through logs.

### What the Worker Layer Solves

A dedicated worker process (or set of processes) handles all background work independently of the API. The API process only does one thing: respond to HTTP requests. The worker process only does one thing: process jobs from a queue.

This separation gives you:

- API restarts do not lose background work — jobs stay in the queue
- Workers can be scaled independently from the API
- Only one worker picks up each job — no duplicate execution
- Failed jobs are retried automatically with backoff
- Dead jobs are visible and inspectable
- Job throughput is observable (queue depth, processing rate, failure rate)

---

## Part 2 — Responsibilities by Layer

### API Process Responsibilities (keep these here)
- Handle HTTP requests and return responses
- Authenticate and authorize requests
- Validate and sanitize input
- Read from MongoDB for user-facing queries
- Write to MongoDB for user-initiated actions
- Enqueue background jobs (push to queue, do not execute inline)
- Emit socket events for real-time UI updates

### Worker Process Responsibilities (move these out)
- Send all emails (welcome, OTP, booking confirmation, session summary, weekly report)
- Send all WhatsApp notifications
- Generate AI summaries and weekly reports (Gemini calls)
- Run all scheduled cron-style jobs (reminders, expiry checks, relapse detection)
- Process forum AI content screening
- Generate PDF reports
- Run database backups
- Process subscription expiry and downgrade
- Send doctor approval/rejection notifications
- Run analytics aggregations
- Run data retention cleanup
- Run monthly reconciliation

The rule is simple: if it takes more than ~50ms or involves an external service call, it belongs in the worker.

---

## Part 3 — Queue Strategy

### Recommended Stack

BullMQ (built on Redis) is the right choice for MindGuard. It is the most mature Node.js queue library, has first-class TypeScript support, supports priorities, retries, backoff, rate limiting, repeatable jobs (replacing node-cron), and has a UI (Bull Board) for visibility. Redis is already a natural fit given the existing in-memory OTP store that should move to Redis anyway.

Alternative if Redis is not available at launch: use a MongoDB-backed queue (agenda or custom). This is lower performance but requires no new infrastructure. It is acceptable for early production but should be migrated to BullMQ + Redis before scale.

### Queue Organization

Do not use a single queue for everything. Separate queues by job category so you can:
- Set different concurrency per queue
- Set different retry policies per queue
- Scale workers per queue independently
- Monitor each queue's health separately

Recommended queue names:

| Queue Name | Purpose |
|---|---|
| `notifications` | Email, WhatsApp, push notifications |
| `ai-processing` | Gemini calls, weekly reports, AI check-ins, forum screening |
| `reminders` | Session reminders, follow-up nudges, mood reminders |
| `reports` | PDF generation, export jobs, analytics aggregations |
| `subscriptions` | Expiry checks, downgrade, renewal reminders |
| `moderation` | Forum AI screening, admin-flagged content review |
| `backups` | Daily database backup, manifest generation |
| `reconciliation` | Monthly financial reconciliation, payout summaries |
| `doctor-ops` | Doctor approval emails, verification status updates |
| `data-retention` | Cleanup of expired records per DPDP Act |

### Priority Handling

Within each queue, jobs should carry a priority value. Lower number = higher priority (BullMQ convention).

| Priority | Jobs |
|---|---|
| 1 (critical) | Crisis alert notifications, OTP delivery, booking confirmation |
| 2 (high) | Session reminders (within 1 hour), doctor approval notifications |
| 3 (normal) | Welcome emails, AI check-ins, weekly reports |
| 4 (low) | Analytics aggregations, data retention cleanup, reconciliation |

### Retry and Backoff Strategy

Each queue should define its own retry policy based on the nature of the job:

Notification jobs (email, WhatsApp):
- Max attempts: 3
- Backoff: exponential, starting at 30 seconds
- Rationale: transient SMTP/API failures are common; 3 attempts covers most cases

AI processing jobs (Gemini calls):
- Max attempts: 2
- Backoff: fixed 60 seconds
- Rationale: Gemini rate limits are the main failure mode; a single retry after a pause is sufficient

Reminder jobs:
- Max attempts: 2
- Backoff: fixed 5 minutes
- Rationale: time-sensitive; if it fails twice, the window has likely passed

Backup jobs:
- Max attempts: 1
- No retry
- Rationale: backups are idempotent by timestamp; a failed backup should alert, not retry silently

Subscription expiry jobs:
- Max attempts: 3
- Backoff: exponential, starting at 1 minute
- Rationale: financial state changes must succeed; retries are safe because the job checks current state before acting

### Idempotency

Every job must be safe to run more than once. This is non-negotiable for retry correctness.

Patterns to enforce idempotency:
- Before sending a welcome email, check `user.welcomeEmailSent === true` — if yes, skip
- Before sending a session reminder, check `booking.reminderSent === true` — if yes, skip
- Before downgrading a subscription, check `subscription.status !== 'expired'` — if already expired, skip
- Before sending a renewal reminder, check `subscription.renewalReminderSent === true` — if yes, skip
- For AI check-ins, check if a check-in message was already created for this user in the current window

These checks already exist in the cron code. They must be preserved when migrating to queue-based jobs.

### Dead-Letter Queue

Any job that exhausts all retry attempts without success must be moved to a dead-letter queue (DLQ). The DLQ is not a discard bin — it is an inspection surface.

- DLQ jobs must be visible in the admin monitoring UI
- DLQ jobs must trigger an alert (log + optional email to admin) when count exceeds a threshold
- DLQ jobs must be manually re-queueable from the admin console
- DLQ jobs must retain their full payload and error trace for debugging

In BullMQ, this is handled via the `failed` job state. A separate "DLQ review" view in Bull Board or a custom admin endpoint surfaces these.


---

## Part 4 — Job Triggers

Every background job in MindGuard falls into one of three trigger categories.

### Event-Driven Jobs
These are enqueued immediately when a specific action happens in the API. The API enqueues the job and returns a response — it does not wait for the job to complete.

| Event | Job Enqueued |
|---|---|
| User registers | `send-welcome-email` |
| Booking created + payment confirmed | `send-booking-confirmation-email`, `send-booking-confirmation-whatsapp` |
| Doctor submits registration | `notify-admin-new-doctor-application` |
| Admin approves doctor | `send-doctor-approval-email` |
| Admin rejects doctor | `send-doctor-rejection-email` |
| Session summary saved by doctor | `send-session-summary-email` |
| Assessment score worsens significantly | `send-relapse-alert-notification` |
| Forum post published | `forum-ai-screen-post` |
| Subscription payment confirmed | `activate-subscription`, `send-subscription-confirmation-email` |
| User requests data export | `generate-export-pdf` |
| User requests report PDF | `generate-report-pdf` |

### Scheduled / Cron-Driven Jobs
These run on a fixed schedule regardless of user activity. In BullMQ, these are "repeatable jobs" — defined once, re-enqueued automatically by the queue system. This replaces `node-cron` entirely in the worker process.

| Schedule | Job |
|---|---|
| Every 30 min | `check-upcoming-session-reminders` |
| Every hour | `process-welcome-email-batch` (for any missed event-driven ones) |
| Daily at 6am IST | `subscription-expiry-check` |
| Daily at 7am IST | `relapse-detection-scan` |
| Every 3 days at 10am IST | `ai-checkin-inactive-users` |
| Every Monday at 9am IST | `follow-up-reminder-scan` |
| Every Sunday at 8am IST | `weekly-wellness-report-batch` |
| Daily at 2am IST | `database-backup` |
| 1st of month at 3am IST | `data-retention-cleanup` |
| 1st of month at 4am IST | `monthly-reconciliation` |
| Every 5 min | `forum-ai-screening-sweep` (catches any missed event-driven screens) |

### Manual / Admin-Triggered Jobs
These are enqueued by an admin action from the admin console or a one-off API call. They are not automated.

| Admin Action | Job |
|---|---|
| Admin clicks "Re-send approval email" | `send-doctor-approval-email` (forced) |
| Admin clicks "Run backup now" | `database-backup` (immediate) |
| Admin clicks "Re-run weekly report" | `weekly-wellness-report-batch` (for specific user or all) |
| Admin clicks "Re-queue failed job" | Re-enqueue from DLQ |
| Admin clicks "Run reconciliation now" | `monthly-reconciliation` (immediate) |
| Developer seeds data | `seed-demo-doctors`, `seed-programs` (dev-only) |

---

## Part 5 — Job Lifecycle

For each major job type, the full lifecycle is defined below.

---

### Job: `send-welcome-email`

Trigger: Event-driven — user registration  
Queue: `notifications`, priority 3  
Payload: `{ userId, email, displayName }`

Processing:
1. Load user from DB, verify `welcomeEmailSent !== true`
2. If already sent, skip (idempotency check)
3. Send welcome email via nodemailer
4. On success, set `user.welcomeEmailSent = true`

Success outcome: Email delivered, flag set, job marked complete  
Failure handling: Retry up to 3 times with exponential backoff. After 3 failures, move to DLQ and log warning.

---

### Job: `send-booking-confirmation-email`

Trigger: Event-driven — booking created + payment confirmed  
Queue: `notifications`, priority 1  
Payload: `{ bookingId, userId, doctorId }`

Processing:
1. Load booking, user, doctor from DB
2. Verify booking status is `upcoming` and payment is `paid`
3. Send confirmation email with session details and join link
4. Send WhatsApp confirmation if phone is available

Success outcome: Email + WhatsApp sent, booking `confirmationSent` flag set  
Failure handling: Retry 3 times. If email fails but WhatsApp succeeds, log partial success. DLQ after exhaustion.

---

### Job: `check-upcoming-session-reminders`

Trigger: Scheduled — every 30 minutes  
Queue: `reminders`, priority 2  
Payload: `{}` (no payload — job queries DB itself)

Processing:
1. Query bookings with `status: upcoming`, `date: today`, `reminderSent: false`
2. For each booking, check if session is within 65 minutes
3. If yes, send WhatsApp reminder, set `reminderSent: true`
4. Yield between users to avoid blocking

Success outcome: All eligible bookings reminded  
Failure handling: Per-booking errors are non-fatal. Retry the whole job once if DB query fails.

---

### Job: `weekly-wellness-report-batch`

Trigger: Scheduled — every Sunday at 8am IST  
Queue: `ai-processing`, priority 3  
Payload: `{ batchSize: 200 }` or `{ userId }` for single-user admin trigger

Processing:
1. Query users with `settings.notifications: true`, limit to batch size
2. For each user, call `generateWeeklyReport(userId)` — this includes Gemini call
3. If report has mood data, send report email
4. Log success/skip per user

Success outcome: Reports sent to all eligible users  
Failure handling: Per-user errors are non-fatal and logged. If Gemini is unavailable, fall back to static summary template. Retry the batch job once if DB query fails at start.

---

### Job: `relapse-detection-scan`

Trigger: Scheduled — daily at 7am IST  
Queue: `ai-processing`, priority 2  
Payload: `{}`

Processing:
1. Aggregate PHQ-9 assessments from last 30 days, grouped by user, min 2 scores
2. For each user, compare latest vs previous score
3. If increase >= 5 points, create in-app notification and enqueue `send-relapse-alert-whatsapp`
4. Log alert sent

Success outcome: At-risk users notified  
Failure handling: Per-user errors non-fatal. Retry job once if aggregation fails.

---

### Job: `forum-ai-screen-post`

Trigger: Event-driven — forum post published  
Queue: `moderation`, priority 2  
Payload: `{ postId, content }`

Processing:
1. Send content to Gemini with moderation prompt
2. Parse JSON response for `safe`, `severity`, `reason`
3. If `severity: high` and `!safe`, set `moderationStatus: auto_hidden`
4. If `severity: medium` and `!safe`, flag for admin review
5. Log outcome

Success outcome: Post screened and actioned  
Failure handling: If Gemini fails, leave post visible and flag for manual review. Retry once. Do not auto-hide on AI failure.

---

### Job: `subscription-expiry-check`

Trigger: Scheduled — daily at 6am IST  
Queue: `subscriptions`, priority 2  
Payload: `{}`

Processing:
1. Find active non-free subscriptions with `endDate < now` and `autoRenew: false`
2. For each, downgrade to free plan, set `status: expired`
3. Enqueue `send-subscription-expired-notification` for each user
4. Find subscriptions expiring within 3 days, `renewalReminderSent: false`
5. For each, enqueue `send-renewal-reminder-notification`, set flag

Success outcome: Expired plans downgraded, reminders sent  
Failure handling: Per-subscription errors non-fatal. Retry job once if initial DB query fails.

---

### Job: `database-backup`

Trigger: Scheduled — daily at 2am IST, or manual admin trigger  
Queue: `backups`, priority 4  
Payload: `{ manual: false }`

Processing:
1. Run `mongodump` against MongoDB URI
2. Write compressed archive to `/backups/` with timestamp filename
3. Clean backups older than 7 days
4. If cloud storage configured, upload archive
5. Log result

Success outcome: Backup file written, old files cleaned  
Failure handling: No retry. On failure, log error and send admin alert email. Manual re-trigger from admin console.

---

### Job: `ai-checkin-inactive-users`

Trigger: Scheduled — every 3 days at 10am IST  
Queue: `ai-processing`, priority 3  
Payload: `{}`

Processing:
1. Find users with no chat messages in last 3 days, `notifications: true`
2. Limit to 50 users per run
3. For each, create a check-in ChatMessage with `isCheckIn: true`
4. Upsert ChatSession record

Success outcome: Check-in messages created, visible in user's chat  
Failure handling: Per-user errors non-fatal. Retry job once if DB query fails.

---

### Job: `monthly-reconciliation`

Trigger: Scheduled — 1st of month at 4am IST, or manual admin trigger  
Queue: `reconciliation`, priority 4  
Payload: `{ month: 'YYYY-MM' }` (defaults to previous month)

Processing:
1. Aggregate paid bookings for the target month
2. Calculate gross, platform revenue (20%), doctor payouts (80%)
3. Find doctors with pending payouts
4. Send reconciliation report email to admin

Success outcome: Report emailed to admin  
Failure handling: Retry once. If email fails, write report to a DB record for admin console retrieval.

---

### Job: `data-retention-cleanup`

Trigger: Scheduled — 1st of month at 3am IST  
Queue: `data-retention`, priority 4  
Payload: `{}`

Processing:
1. Delete ChatMessages with `retentionExpiresAt < now`
2. Delete MoodLogs with `retentionExpiresAt < now`
3. Count expired Assessments and SessionSummaries (log only, do not delete — manual archive required)
4. Log counts

Success outcome: Expired records deleted, counts logged  
Failure handling: Retry once. Log all counts before and after for audit trail.


---

## Part 6 — Monitoring and Reliability

### Queue Health Metrics

The following metrics must be observable at all times, either via Bull Board UI or a custom admin endpoint:

- Active jobs (currently being processed)
- Waiting jobs (queued, not yet picked up)
- Delayed jobs (scheduled for future execution)
- Failed jobs (exhausted retries, in DLQ)
- Completed jobs (last 24h count)
- Processing rate (jobs/minute per queue)
- Queue depth trend (growing = worker is falling behind)

### Stuck Job Detection

A job is "stuck" if it has been in `active` state longer than its expected max duration. Each queue should define a `lockDuration` (BullMQ's job lock timeout):

| Queue | Expected Max Duration | Lock Duration |
|---|---|---|
| `notifications` | 30 seconds | 60 seconds |
| `ai-processing` | 3 minutes | 5 minutes |
| `reminders` | 2 minutes | 4 minutes |
| `reports` | 5 minutes | 10 minutes |
| `backups` | 10 minutes | 15 minutes |
| `subscriptions` | 2 minutes | 4 minutes |
| `moderation` | 1 minute | 2 minutes |

If a job exceeds its lock duration, BullMQ automatically makes it available for re-processing. This handles worker crashes mid-job.

### Retry Visibility

Every retry attempt must be logged with:
- Job ID
- Queue name
- Attempt number
- Error message
- Next retry time

This goes to the existing Winston logger with a structured format so it can be queried in production log aggregation (e.g. Papertrail, Logtail, CloudWatch).

### Worker Logs

Worker processes should log at these points:
- Job picked up: `[WORKER] job_name job_id started`
- Job completed: `[WORKER] job_name job_id completed in Xms`
- Job failed (retryable): `[WORKER] job_name job_id attempt N failed: error`
- Job failed (final): `[WORKER] job_name job_id DEAD after N attempts: error`
- Queue depth warning: `[WORKER] queue_name depth=X — worker may be falling behind`

### Alerts for Failed Jobs

The following conditions should trigger an admin alert (email or Slack webhook):

- Any job moves to DLQ (dead-letter) — immediate alert
- Backup job fails — immediate alert
- Reconciliation job fails — immediate alert
- DLQ depth exceeds 10 jobs — daily digest alert
- Any queue depth exceeds 500 waiting jobs — alert (worker may be down)
- Worker process crashes and does not restart within 5 minutes — alert (PM2/systemd handles restart, but alert if it keeps crashing)

---

## Part 7 — Scaling Strategy

### Worker Scaling Model

Workers scale independently from the API. The scaling unit is a worker process, not an API replica.

Each worker process can run multiple concurrent job processors. Concurrency is set per queue:

| Queue | Initial Concurrency | Scale Trigger |
|---|---|---|
| `notifications` | 5 | Queue depth > 100 |
| `ai-processing` | 2 | Queue depth > 20 (Gemini rate limits apply) |
| `reminders` | 3 | Queue depth > 50 |
| `reports` | 2 | Queue depth > 10 |
| `backups` | 1 | Never scale — single writer |
| `subscriptions` | 3 | Queue depth > 50 |
| `moderation` | 3 | Queue depth > 30 |

### Horizontal Worker Scaling

When a single worker process is not enough, add more worker processes. BullMQ handles distributed locking via Redis — multiple workers on the same queue will not process the same job twice. This is safe to scale horizontally.

For MindGuard's current scale (thousands of users, not millions), a single worker process with the concurrency settings above is sufficient. A second worker process is the first scaling step.

### Burst Traffic Handling

Burst scenarios in MindGuard:
- Booking surge (e.g. after a marketing campaign) — many `send-booking-confirmation-email` jobs enqueued at once
- Weekly report Sunday morning — up to 200 Gemini calls queued simultaneously

For booking surges: the `notifications` queue with concurrency 5 handles ~300 emails/minute. This is sufficient for early scale. If needed, increase concurrency to 10.

For weekly report bursts: the `ai-processing` queue is intentionally low concurrency (2) to respect Gemini rate limits. The batch processes sequentially per user. This is by design — the report is not time-critical to the minute.

### Prioritization of Urgent vs Non-Urgent

Urgent jobs (priority 1-2) are always processed before non-urgent jobs (priority 3-4) within the same queue. This means:
- A booking confirmation email will always be processed before a weekly report email, even if the weekly report was enqueued first
- A session reminder will always be processed before a follow-up nudge
- A crisis alert notification will always be processed before an analytics aggregation

This is enforced by BullMQ's priority queue feature.

---

## Part 8 — Storage and Performance Concerns

### What Must Not Block the API

These operations currently happen inline in API request handlers and must be moved to the worker queue:

- Sending emails in `authController` (OTP emails are acceptable inline for UX, but booking/session emails must be queued)
- Generating weekly reports in `weeklyReport.js` when called from a cron inside the API process
- Forum AI screening in `forumController` — any Gemini call must be async
- PDF generation in `pdfGenerator.js` — never inline in a request handler
- WhatsApp delivery in `whatsappController` — enqueue, do not await inline

The rule: if the user does not need the result of the operation to render their next screen, it goes to the queue.

### What Should Be Cached

- User notification preferences (`settings.notifications`) — cache in Redis with 5-minute TTL to avoid repeated DB reads in reminder loops
- Doctor profile data used in booking confirmation emails — cache for 10 minutes
- Weekly report stats (mood averages, chat counts) — cache the computed stats for 1 hour after generation to avoid re-running aggregations if the email fails and retries
- Gemini model instance — reuse across jobs in the same worker process, do not re-initialize per job

### What Should Be Deferred

- Analytics aggregations — never run on request. Always deferred to the `reports` queue, triggered by a scheduled job or admin action
- PDF generation — always deferred. Return a "report is being generated" response to the user, then deliver via email or make available for download when ready
- Session summary AI generation — if a doctor saves a session summary, the AI enhancement of that summary should be deferred to the `ai-processing` queue, not blocking the save response
- Data retention cleanup — always deferred to the scheduled monthly job

### What Should Be Batched

- Welcome emails — the current hourly cron batches users who signed up in the previous hour. This pattern is correct and should be preserved in the worker. Batch size: 20 per run.
- Weekly reports — batch of 200 users per Sunday run. If the user base grows, split into multiple batches of 200 with a delay between batches.
- Subscription expiry checks — batch of 100 per daily run. Process in chunks to avoid large DB writes in a single transaction.
- AI check-ins — batch of 50 per 3-day run. Gemini rate limits make larger batches risky.
- Follow-up reminders — batch of 50 per Monday run.
- Data retention deletes — use `deleteMany` with indexed queries, not per-document deletes.


---

## Part 9 — MindGuard-Specific Job Inventory

This is the complete concrete job map for MindGuard. Every background job the system needs, with its queue, trigger type, and current status.

| Job Name | Queue | Trigger | Current State |
|---|---|---|---|
| `send-welcome-email` | `notifications` | Event: user registration | Exists in cron (hourly batch) — move to event-driven |
| `send-booking-confirmation-email` | `notifications` | Event: booking + payment confirmed | Exists inline in bookingController — move to queue |
| `send-booking-confirmation-whatsapp` | `notifications` | Event: booking + payment confirmed | Exists inline — move to queue |
| `send-session-reminder-whatsapp` | `reminders` | Scheduled: every 30 min | Exists in cron — migrate to worker |
| `send-session-summary-email` | `notifications` | Event: doctor saves session summary | Exists inline in sessionController — move to queue |
| `send-doctor-approval-email` | `doctor-ops` | Event: admin approves doctor | Exists inline in adminController — move to queue |
| `send-doctor-rejection-email` | `doctor-ops` | Event: admin rejects doctor | Exists inline — move to queue |
| `send-relapse-alert-notification` | `notifications` | Scheduled: daily 7am + event: assessment worsens | Exists in cron — migrate to worker |
| `send-subscription-expired-notification` | `subscriptions` | Scheduled: daily 6am | Exists in cron — migrate to worker |
| `send-renewal-reminder-notification` | `subscriptions` | Scheduled: daily 6am | Exists in cron — migrate to worker |
| `send-follow-up-reminder-notification` | `reminders` | Scheduled: every Monday 9am | Exists in cron — migrate to worker |
| `weekly-wellness-report-batch` | `ai-processing` | Scheduled: every Sunday 8am | Exists in cron — migrate to worker |
| `ai-checkin-inactive-users` | `ai-processing` | Scheduled: every 3 days 10am | Exists in cron — migrate to worker |
| `forum-ai-screen-post` | `moderation` | Event: forum post published + Scheduled: every 5 min sweep | Exists in cron — split into event + sweep |
| `database-backup` | `backups` | Scheduled: daily 2am + manual | Exists in cron — migrate to worker |
| `subscription-expiry-check` | `subscriptions` | Scheduled: daily 6am | Exists in cron — migrate to worker |
| `relapse-detection-scan` | `ai-processing` | Scheduled: daily 7am | Exists in cron — migrate to worker |
| `data-retention-cleanup` | `data-retention` | Scheduled: 1st of month 3am | Exists in cron — migrate to worker |
| `monthly-reconciliation` | `reconciliation` | Scheduled: 1st of month 4am + manual | Exists in cron — migrate to worker |
| `generate-report-pdf` | `reports` | Event: user requests report | Exists inline in exportController — move to queue |
| `generate-export-pdf` | `reports` | Event: user requests data export | Exists inline — move to queue |
| `notify-admin-new-doctor-application` | `doctor-ops` | Event: doctor submits registration | Not yet implemented — add as new job |
| `activate-subscription` | `subscriptions` | Event: payment webhook confirmed | Partially inline — move to queue |
| `send-subscription-confirmation-email` | `notifications` | Event: subscription activated | Not yet implemented — add as new job |
| `analytics-aggregation-daily` | `reports` | Scheduled: daily (time TBD) | Not yet implemented — future |
| `send-mood-reminder-push` | `reminders` | Scheduled: daily (user-configured time) | Not yet implemented — future |

---

## Part 10 — Implementation Priority

### Essential Now (Phase 1 — Before Production Launch)

These are the jobs that, if they fail silently or run in the API process, will cause real user-facing problems or data integrity issues.

1. Separate the worker process from the API process — even if using a simple in-process queue initially, the architecture must be separated so crons do not run in API replicas
2. `send-welcome-email` — move from hourly cron batch to event-driven queue job
3. `send-booking-confirmation-email` + `send-booking-confirmation-whatsapp` — move out of inline API handler
4. `send-session-reminder-whatsapp` — migrate from cron to worker queue
5. `subscription-expiry-check` — migrate from cron to worker (financial state, must not double-run)
6. `database-backup` — migrate from cron to worker with proper failure alerting
7. `forum-ai-screen-post` — move Gemini call out of API process entirely
8. Dead-letter queue visibility — any failed job must be inspectable, not silently dropped

### Next (Phase 2 — First Month Post-Launch)

These improve reliability and user experience but are not launch blockers.

9. `weekly-wellness-report-batch` — migrate from cron to worker with proper batching and Gemini fallback
10. `relapse-detection-scan` — migrate from cron to worker
11. `ai-checkin-inactive-users` — migrate from cron to worker
12. `send-doctor-approval-email` / `send-doctor-rejection-email` — move out of inline admin controller
13. `generate-report-pdf` / `generate-export-pdf` — move out of inline export controller
14. `monthly-reconciliation` — migrate from cron to worker with DB fallback if email fails
15. `data-retention-cleanup` — migrate from cron to worker
16. Bull Board or equivalent monitoring UI — queue health must be visible to admin

### Future-Ready (Phase 3 — Scale)

These are not needed at launch but the architecture above supports them without redesign.

17. `analytics-aggregation-daily` — daily pre-computed analytics for admin dashboard
18. `send-mood-reminder-push` — user-configured daily push notification reminders
19. `notify-admin-new-doctor-application` — real-time admin notification on new doctor signup
20. `send-subscription-confirmation-email` — post-payment subscription welcome email
21. Multi-worker horizontal scaling — add a second worker process when queue depth consistently exceeds thresholds
22. Redis migration for OTP store — the in-memory OTP store in `emailService.js` should move to Redis when the worker infrastructure is in place, since Redis will already be available for BullMQ

---

## Optional Follow-Up Suggestions

These are ideas that emerged from this analysis but are outside the scope of this blueprint. Do not apply them without a separate design pass.

- Consider a webhook retry queue for Razorpay payment webhooks — if the webhook handler fails, the payment event is lost
- Consider a separate `crisis-alerts` queue with priority 0 (above all others) for any job triggered by crisis keyword detection in chat
- The `socketHandler.js` emits real-time events — consider whether some of these should be worker-emitted rather than API-emitted for consistency
- The in-memory OTP store is a single-process concern — when workers are introduced, OTP verification must use Redis or MongoDB, not in-memory Map
- Bull Board (the BullMQ admin UI) can be mounted as a protected route in the existing Express app under `/admin/queues` with admin auth middleware — no separate service needed

