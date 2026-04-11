# MindGuard AI - Performance Optimization Blueprint
# MindGuard AI - Performance Optimization Blueprint

> Built on top of the completed production architecture and security blueprint.
> This document covers only the performance optimization layer.
> No code changes. No architecture rewrites. Optimization reference only.

---

## Overview

MindGuard AI is a Next.js 14 frontend backed by a Node.js/Express API, MongoDB Atlas, Socket.io for real-time messaging, and Gemini AI for chat. The platform serves patients, doctors, and admins across mobile and desktop. Performance work is scoped to the existing stack - no new infrastructure is introduced unless it directly resolves a measured bottleneck.

This blueprint is organized by domain, followed by a phased rollout priority list.

---

## 1. Performance Targets

These are the measurable goals that define "done" for each optimization area.

| Metric | Current Baseline | Target |
|---|---|---|
| Dashboard LCP (mobile) | unmeasured | < 2.5s |
| Dashboard TTI | unmeasured | < 3.5s |
| Doctor listing p95 API | unmeasured | < 500ms |
| Doctor listing p95 (cached) | - | < 100ms |
| AI chat first token | unmeasured | < 2s |
| AI chat full response | unmeasured | < 5s |
| Login API p95 | unmeasured | < 800ms |
| Booking slot check p95 | unmeasured | < 300ms |
| Socket message delivery | unmeasured | < 200ms |
| PDF report generation | unmeasured | < 8s (async) |
| Weekly cron (200 users) | unmeasured | < 60s total |
| k6 load: 500 VUs p95 | unmeasured | < 2000ms |
| k6 stress: 1000 VUs error rate | unmeasured | < 10% |
| Core Web Vitals (LCP/CLS/FID) | unmeasured | Pass (green) |

Baselines must be measured before any optimization work begins. Use the existing k6 scripts plus Lighthouse CI to establish them.

---
## 2. Frontend Performance

### 2.1 Dashboard Page

The dashboard (/dashboard) is the most data-heavy page. It currently fires at least 5 sequential API calls on mount: analytics/dashboard, chat/analysis, bookings/my (upcoming), bookings/my (completed), and subscription/my. Each widget also fires its own independent request (care-path/latest, programs/my).

Optimizations:

- Consolidate the 5 mount-time API calls into a single /api/analytics/dashboard-full endpoint that returns all required data in one round trip. The backend can run the sub-queries in parallel with Promise.all. This eliminates 4 network waterfalls on every dashboard load.
- The CarePathWidget and ActiveProgramWidget each fire their own API calls after mount. Move these into the consolidated endpoint response as optional fields - only included if data exists.
- The UpgradePrompt component dynamically imports pi and fires a subscription check. This should be included in the consolidated response, not a separate lazy call.
- Implement stale-while-revalidate on the dashboard data: show cached data immediately, refresh in background. Use SWR or React Query for this pattern.
- Skeleton loading states are already implemented - ensure they render on the first paint before any data arrives, not after a loading state flip.
- The wellness score bar animates via CSS 	ransition-all duration-1000 - this is fine, but ensure the initial render does not cause layout shift (CLS). Set explicit height on the bar container.

### 2.2 Doctor Listing Page

The /doctors page renders a paginated grid of doctor cards with filters. Key concerns:

- Doctor cards with photos should use 
ext/image with explicit width and height to prevent CLS. Lazy-load images below the fold.
- Filter state changes should debounce API calls by 300ms to avoid firing a request on every keystroke in fee range inputs.
- The doctor listing API already sets Cache-Control: public, max-age=300 - the frontend should respect this and not bypass it with cache-busting query params on every render.
- Paginated results should be appended (infinite scroll or "load more") rather than replacing the full list, to avoid re-rendering the entire grid on each page change.
- The AI match endpoint (/api/doctors/match) runs a MongoDB query and returns up to 6 doctors. This should be called once on page load with assessment scores from local storage, not on every filter change.

### 2.3 Chat Page

The chat UI (/chat) is latency-sensitive. Users expect near-instant feedback.

- Show a typing indicator immediately when the user sends a message - before the API call returns. This is a perceived performance improvement that costs nothing.
- Stream AI responses using Server-Sent Events (SSE) or chunked transfer encoding. Currently the full response is buffered and returned at once. Streaming the Gemini response token-by-token reduces perceived latency from ~3-5s to near-instant first token.
- Chat history is fetched on mount. Cache the last 30 messages in sessionStorage keyed by sessionId. On mount, render cached messages immediately, then sync with the server in the background.
- The VoiceAssistant component should be code-split and loaded only when the user activates it, not on initial page load.
- ChatBubble renders markdown. Ensure the markdown parser is not re-parsing unchanged messages on every render - memoize bubble content with React.memo.

### 2.4 Next.js Bundle Optimization

- Run 
ext build with ANALYZE=true (using @next/bundle-analyzer) to identify large chunks. Target: no single JS chunk over 200KB gzipped.
- The i18n system (lib/i18n.ts) loads all locale strings at startup. Split locale files by route - only load the strings needed for the current page.
- LanguageContext and ThemeContext wrap the entire app. Ensure they do not trigger full-tree re-renders on language/theme change. Use useMemo on context values.
- Audit third-party imports. Lucide React, Recharts, and date-fns are common sources of bundle bloat. Import only the specific icons and functions used, not entire packages.
- Enable Next.js experimental.optimizeCss and experimental.optimizePackageImports in 
ext.config.js for automatic tree-shaking of large packages.

### 2.5 Image and Asset Optimization

- All doctor profile photos served from Cloudinary should use Cloudinary's transformation URL parameters to serve WebP at the correct display size (e.g., w_80,h_80,c_fill,f_webp for avatar thumbnails).
- The landing page hero section (HeroSection.tsx) should use 
ext/image with priority for the above-the-fold image to trigger early preload.
- Static assets (fonts, icons) should be served with Cache-Control: public, max-age=31536000, immutable via the CDN layer.
- The PWA manifest and service worker (public/sw.js) should cache the app shell (HTML, CSS, core JS) for offline-first loading. The current sw.js should be audited to ensure it caches the right assets and does not serve stale API responses.

### 2.6 Mobile Performance

MindGuard is primarily a mobile product. The BottomNav component renders on all mobile views.

- Ensure BottomNav is not re-rendering on every route change. Wrap it in React.memo and ensure its props are stable references.
- Touch targets on the bottom nav must be at least 44x44px to avoid tap delay on mobile.
- Avoid position: fixed elements that trigger paint on scroll. The bottom nav and navbar should use will-change: transform only if they animate, not statically.
- Test on a mid-range Android device (Moto G series equivalent) as the performance baseline, not a flagship phone.

---
## 3. Backend / API Performance

### 3.1 Response Time Targets by Endpoint Category

| Category | p95 Target | Notes |
|---|---|---|
| Health check | < 50ms | No DB query |
| Auth (login/register) | < 800ms | bcrypt is intentionally slow |
| Doctor listing (uncached) | < 500ms | Indexed query + pagination |
| Doctor listing (cached) | < 100ms | Redis cache hit |
| Dashboard analytics | < 600ms | Parallel sub-queries |
| Booking slot check | < 300ms | Indexed query |
| Chat send message | < 200ms (local) + AI time | Gemini is the bottleneck |
| Notification fetch | < 200ms | Indexed, paginated |
| PDF report generation | async | Offloaded to worker queue |

### 3.2 Express Middleware Stack

The current middleware stack runs on every request: WAF, request tracer, sanitize, security logger, CORS, JSON parser, rate limiter. Order matters for performance.

- Move the WAF IP blocklist check to the very first middleware position - blocked IPs should be rejected before any other processing.
- The 
equestTracer middleware generates a UUID and attaches it to every request. Ensure this uses a fast UUID generator (crypto.randomUUID() is faster than uuid v4 npm package).
- The sanitize middleware runs on every request body. Scope it to only POST/PUT/PATCH methods - GET requests have no body to sanitize.
- Rate limiting counters are currently in-process memory (WAF). Move to Redis before horizontal scaling. In-memory rate limiting is per-instance and breaks under load balancing.

### 3.3 Doctor Listing API

getDoctors in doctorController.js runs a MongoDB find with up to 6 filter conditions, a sort, skip, and limit, plus a secondary in-memory sort for completeness ranking. This is the highest-traffic public endpoint.

- The completeness re-sort in JavaScript (after the DB query) defeats the purpose of the DB-level sort. Move completeness scoring into a stored field on the Doctor document (completenessScore, updated on profile save) and sort by it in the DB query directly.
- The Promise.all([Doctor.find(...), Doctor.countDocuments(...)]) pattern is correct - keep it.
- Add a Redis cache layer: cache the result of common filter combinations (no filters, category=counselor, etc.) for 5 minutes. Key: doctors:list:{hash of query params}. Invalidate on doctor profile update or verification status change.
- The getDoctorSlots endpoint queries Booking for booked slots on every call. Cache slot availability per doctor per date for 60 seconds in Redis. Key: slots:{doctorId}:{date}.

### 3.4 Analytics / Dashboard Endpoint

The /api/analytics/dashboard endpoint is called on every dashboard load. It currently runs multiple sequential or parallel queries across MoodLog, ChatMessage, Assessment, Booking, and User collections.

- Audit the query plan: ensure all queries use indexed fields. userId must be indexed on every user-data collection.
- Aggregate stats (totalChats, totalJournals, totalMoodLogs) change infrequently. Cache them per user for 5 minutes in Redis. Key: dashboard:stats:{userId}.
- weeklyMoods requires the last 7 days of MoodLog. This query should use a compound index on {userId, createdAt}.
- The latestAssessment lookup should use a compound index on {userId, type, createdAt} with a limit of 1 per type.
- wellnessScore and currentRiskLevel are stored on the User document - no separate query needed, just include them in the User select.

### 3.5 Booking Flow

The booking flow involves: slot availability check ? booking creation ? payment initiation ? payment verification ? session link generation. Each step is a separate API call.

- Slot availability check (getDoctorSlots) must be fast and accurate. Use an optimistic lock pattern: check availability, create booking with status: 'pending', then confirm after payment. This prevents double-booking without a distributed lock.
- The Razorpay order creation in paymentController is a synchronous external API call. Add a 5-second timeout and a retry with exponential backoff (max 2 retries) to handle Razorpay latency spikes.
- Daily.co room creation (dailyco.js) is called synchronously during booking confirmation. Move this to a background job triggered after payment verification - the session link can be generated and stored asynchronously, then fetched by the frontend when needed.
- Index Booking on {doctorId, date, status} for the slot availability query and {userId, status, createdAt} for the user's booking list.

### 3.6 Notification Endpoint

/api/notifications is polled by the frontend on every page load (and potentially on an interval). This is a high-frequency read endpoint.

- Add a Redis cache per user: 
otifications:{userId} with a 30-second TTL. Invalidate on new notification creation.
- The Socket.io pushNotificationToUser already pushes real-time notifications - the frontend should rely on this for new notifications and only poll on initial load, not on an interval.
- Paginate notifications: return only the 20 most recent unread, not all notifications. Add a ?limit=20&unreadOnly=true default.
- Add a compound index on {userId, read, createdAt} for efficient unread notification queries.

---
## 4. AI Response Performance

### 4.1 Current Architecture

chatController.js calls Gemini via callGemini(), which tries up to 4 models in sequence with a 9-second timeout per model. The full response is buffered and returned as a single JSON payload. Crisis responses bypass Gemini entirely and return a hardcoded string.

### 4.2 Model Fallback Chain

The current fallback order is: gemini-2.5-flash-lite ? gemini-1.5-flash ? gemini-1.5-flash-8b ? gemini-1.0-pro. This is correct for cost and speed. The 9-second timeout per model means worst-case latency before fallback is 9 seconds per failed model.

- Reduce the per-model timeout to 6 seconds. If gemini-2.5-flash-lite does not respond in 6 seconds, it is overloaded - fall through immediately.
- Track model success/failure rates in a rolling 5-minute window (in Redis). If a model has >30% failure rate in the window, skip it in the fallback chain until the window resets. This avoids wasting 6 seconds on a model that is known to be degraded.
- The uildSmartFallback() function provides a reasonable local response when all models are exhausted. Ensure it is always fast (< 5ms) - it currently is, as it is pure JavaScript.

### 4.3 Response Streaming

Currently the full AI response is buffered before being sent to the client. This means the user sees nothing for 2-5 seconds, then the full response appears at once.

- Implement SSE (Server-Sent Events) streaming for the chat endpoint. Gemini's Node.js SDK supports streaming via generateContentStream(). Send each text chunk as an SSE event as it arrives.
- The frontend ChatWindow component should handle SSE and append tokens to the current bubble as they arrive, matching the UX of ChatGPT/Claude.
- Crisis responses and smart fallback responses are already instant - they do not need streaming.
- The session analysis (nalyzeSession) runs after the AI response is sent. Keep it as a background setImmediate call - do not block the response on it.

### 4.4 Context Window Management

chatController fetches the last 30 messages from MongoDB and sends up to 20 as history to Gemini. Each message round-trip to MongoDB adds latency.

- Cache the last 20 messages per session in Redis. Key: chat:history:{userId}:{sessionId}. TTL: 2 hours (session window). On new message, append to the Redis list and trim to 20. Only fall back to MongoDB if the Redis key is missing.
- The history is cleaned into alternating user/model pairs before sending to Gemini. This cleaning loop runs in JavaScript - it is fast, but ensure it does not mutate the cached array.

### 4.5 Subscription Check

Every chat message triggers a Subscription lookup to enforce the free-tier 20-message daily limit. This adds a MongoDB round-trip to every message.

- Cache the subscription plan and daily usage counter in Redis. Key: sub:{userId}. TTL: until midnight IST (calculate remaining seconds). On message send, increment the Redis counter atomically with INCR. Only write back to MongoDB when the counter changes plan state (hits the limit) or at end of day.
- This reduces the subscription check from a MongoDB query to a Redis INCR - sub-millisecond.

### 4.6 Forum AI Screening

The forum screening cron (startForumAIScreeningCron) runs every 5 minutes and calls Gemini for each new post. This is a background job and does not affect user-facing latency, but it does consume Gemini API quota.

- Batch posts: instead of calling Gemini once per post, send up to 5 posts in a single prompt and parse the JSON array response. This reduces API calls by 5x.
- Use gemini-2.5-flash-lite exclusively for moderation - it is the cheapest and fastest model, and moderation prompts are simple classification tasks.

---

## 5. Chat Responsiveness and Messaging Performance

### 5.1 Socket.io Configuration

The current Socket.io setup uses in-memory state (ctiveUsers Map, 
oomHistory Map). This works for a single server instance but breaks under horizontal scaling.

- Add the Redis adapter (@socket.io/redis-adapter) before deploying more than one server instance. This allows Socket.io events to be broadcast across all instances.
- The 
oomHistory Map stores the last 50 messages per room in process memory. Move this to Redis: 
oom:history:{roomId} as a Redis List with LPUSH + LTRIM to 50. This persists history across server restarts.
- The ctiveUsers Map is used only for presence counts. Move to Redis: presence:{userId} with a 30-second TTL, refreshed on heartbeat. This enables accurate presence across instances.

### 5.2 Booking Direct Messages

The booking messages page (/bookings/[id]/messages) uses Socket.io rooms for real-time messaging between patient and doctor. Messages are also persisted to DirectMessage in MongoDB.

- On room join, fetch the last 50 messages from MongoDB and emit them as 
oom_history. Cache this in Redis (dm:history:{bookingId}) with a 5-minute TTL to avoid repeated DB reads when both parties are active.
- Message persistence to MongoDB should be fire-and-forget from the socket handler - emit the message to the room immediately, then persist asynchronously. Do not await the DB write before emitting.
- Add a read receipt mechanism: when a user reads messages, mark them as read in a Redis set (dm:read:{bookingId}:{userId}). Sync to MongoDB in a background job every 60 seconds, not on every read event.

### 5.3 Typing Indicators

The current 	yping event broadcasts to all connected clients (socket.broadcast.emit). This is a global broadcast - every connected user receives every typing event from every other user.

- Scope typing events to the relevant room: socket.to(room).emit('user_typing', data) instead of socket.broadcast.emit. This is a correctness fix that also reduces unnecessary event delivery.

### 5.4 Connection Management

- Set a Socket.io ping timeout of 20 seconds and ping interval of 10 seconds. The defaults are too long for mobile connections that drop silently.
- On reconnect, the client should re-join its rooms automatically. Ensure the frontend reconnect handler calls join_room and join_booking_room again after reconnection.
- Limit the maximum number of concurrent Socket.io connections per IP to 5 (configurable). This prevents a single client from opening many connections and exhausting server resources.

---
## 6. Database / Query Optimization

### 6.1 Index Audit

The existing `ensureIndexes.js` syncs schema-defined indexes on startup. The following compound indexes are missing or need verification:

| Collection | Index | Query it serves |
|---|---|---|
| ChatMessage | `{userId, sessionId, createdAt}` | Chat history fetch |
| ChatMessage | `{userId, createdAt, role}` | AI check-in distinct query |
| MoodLog | `{userId, createdAt}` | Weekly mood trend |
| Assessment | `{userId, type, createdAt}` | Latest PHQ9/GAD7 lookup |
| Booking | `{doctorId, date, status}` | Slot availability check |
| Booking | `{userId, status, createdAt}` | User booking list |
| Notification | `{userId, read, createdAt}` | Unread notification fetch |
| DirectMessage | `{bookingId, createdAt}` | Message history fetch |
| Subscription | `{userId}` | Subscription lookup (unique) |
| ForumPost | `{moderationStatus, createdAt}` | Forum AI screening cron |
| Doctor | `{verificationStatus, isActive, rating}` | Doctor listing sort |
| Doctor | `{verificationStatus, isActive, languages, sessionFees.thirtyMin}` | AI match query |

Run `explain("executionStats")` on each of these queries in Atlas to confirm index usage before and after adding indexes.

### 6.2 Aggregation Pipeline Optimization

The relapse detection cron runs a MongoDB aggregation across all PHQ-9 assessments in the last 30 days. At scale this becomes expensive.

- Add a `$match` stage first (always) to filter by `createdAt` before any `$group`. The current pipeline does this correctly - verify the index on `{type, createdAt}` is used by the match stage.
- The monthly reconciliation cron aggregates all paid bookings for a month. Add an index on `{paymentStatus, date}` to support this query.
- Admin analytics queries (user counts, booking stats) should run against a MongoDB read replica, not the primary. Set `readPreference: 'secondaryPreferred'` on the Mongoose connection used for analytics.

### 6.3 Lean Queries

Every `find()` that does not need Mongoose document methods should use `.lean()`. This returns plain JavaScript objects instead of Mongoose documents, which is 2-3x faster for read-only operations.

Audit the following controllers and add `.lean()` where missing:
- `cronJobs.js` - all cron queries already use `.lean()` correctly
- `doctorController.getDoctors` - already uses `.lean()` on the count query but not the find. Add `.lean()` to the `Doctor.find()` call
- `analyticsController` - audit all find/aggregate calls
- `notificationController` - add `.lean()` to notification fetch

### 6.4 Projection

Every query should select only the fields it needs. Returning full documents when only 3 fields are used wastes bandwidth and memory.

- `getDoctors` already uses `.select('-bankDetails -documents')` - good. Add explicit positive projection for the fields actually rendered in the card (name, photo, bio, rating, category, languages, sessionFees, availability, verificationStatus).
- `getDoctorById` returns the full doctor document minus bank details. Add projection to exclude internal fields not needed by the profile page.
- Chat history queries should select only `{role, content, createdAt}` - not the full message document including metadata, emotions, and performance fields.

### 6.5 Connection Pooling

MongoDB Atlas connection pool defaults are conservative. For a production Express server:

- Set `maxPoolSize: 20` on the Mongoose connection options (current default is 5).
- Set `minPoolSize: 5` to keep connections warm.
- Set `serverSelectionTimeoutMS: 5000` and `socketTimeoutMS: 30000`.
- Monitor pool utilization in Atlas - if pool is consistently at max, increase it or add a read replica.

---

## 7. Worker / Background Job Offloading

### 7.1 Current State

All background work runs in the same Express process via `node-cron`. This means:
- A slow cron job (weekly report for 200 users) competes with API request handling for the event loop
- A cron crash can affect the API server
- Cron jobs cannot be scaled independently

The `safeAsync` wrapper with `setImmediate` already yields to the event loop between iterations - this is good practice and should be kept.

### 7.2 Jobs That Must Be Offloaded

The following jobs are CPU/IO-intensive enough to warrant moving to a dedicated worker process using BullMQ + Redis:

| Job | Current Location | Reason to Offload |
|---|---|---|
| PDF report generation | `pdfGenerator.js` (sync, in-request) | CPU-intensive, blocks event loop |
| Weekly report emails | `cronJobs.js` | Loops over 200 users, sends emails |
| Welcome emails | `cronJobs.js` | Nodemailer calls in cron loop |
| Daily.co room creation | `bookingController` (sync) | External API call in booking flow |
| Session analysis (Gemini) | `chatController` (setImmediate) | Already async - formalize as queue job |
| Forum AI screening | `cronJobs.js` (every 5 min) | Gemini API calls in cron |
| Monthly reconciliation email | `cronJobs.js` | Email + aggregation |

### 7.3 Jobs That Can Stay In-Process

These jobs are lightweight enough to remain in the cron process:

| Job | Reason |
|---|---|
| Session reminder (every 30 min) | Simple DB query + WhatsApp call |
| Subscription expiry check (daily) | Simple find + update loop |
| Relapse detection (daily) | Aggregation + notification create |
| Follow-up reminder (weekly) | Simple find + notification create |
| Data retention cleanup (monthly) | deleteMany - fast with index |
| AI check-in (every 3 days) | Small user set (limit 50) |

### 7.4 BullMQ Queue Design

When BullMQ is introduced (Stage 2 per the security blueprint), use these queues:

| Queue Name | Jobs | Concurrency | Retry |
|---|---|---|---|
| `email-queue` | Welcome email, weekly report email, reconciliation email | 3 | 3x with backoff |
| `report-queue` | PDF generation, session analysis | 2 | 2x |
| `ai-queue` | Forum screening, session analysis | 2 | 1x |
| `booking-queue` | Daily.co room creation, booking confirmation | 5 | 3x |

Until BullMQ is introduced, the `setImmediate` pattern in cron jobs is the correct interim approach. Do not block the event loop on any cron iteration.

### 7.5 PDF Report Generation

`pdfGenerator.js` runs synchronously in the request handler for report exports. At scale this blocks the event loop for the duration of PDF generation.

- Move PDF generation to a background job immediately: the API endpoint returns a `202 Accepted` with a `jobId`, the client polls `GET /api/reports/status/:jobId` until the PDF is ready, then downloads it.
- Store the generated PDF buffer in Redis temporarily (TTL: 15 minutes) keyed by `report:{jobId}`. Stream it to the client on download, then delete from Redis.
- This is the single highest-impact offloading change for API responsiveness.

---

## 8. Caching Strategy

### 8.1 Cache Layers

MindGuard uses three cache layers:

1. **CDN (Cloudflare)** - static assets, Next.js static pages
2. **Redis** - API response cache, session data, rate limiting, Socket.io state
3. **HTTP Cache-Control** - browser cache for API responses where appropriate

### 8.2 Redis Cache Keys and TTLs

| Key Pattern | Content | TTL | Invalidation |
|---|---|---|---|
| `doctors:list:{queryHash}` | Doctor listing results | 5 min | Doctor profile update, verification change |
| `doctor:{id}` | Single doctor profile | 10 min | Doctor profile update |
| `slots:{doctorId}:{date}` | Available booking slots | 60 sec | New booking created |
| `dashboard:stats:{userId}` | User dashboard stats | 5 min | New mood log, chat, journal |
| `notifications:{userId}` | Recent notifications | 30 sec | New notification created |
| `sub:{userId}` | Subscription plan + daily usage | Until midnight IST | Plan upgrade, daily reset |
| `chat:history:{userId}:{sessionId}` | Last 20 chat messages | 2 hours | New message sent |
| `room:history:{roomId}` | Last 50 peer support room messages | 24 hours | New room message |
| `otp:{identifier}` | OTP code | 10 min | OTP verified or expired |
| `rl:{ip}:{endpoint}` | Rate limit counter | 1 min | Automatic TTL expiry |
| `report:{jobId}` | Generated PDF buffer | 15 min | Downloaded or expired |
| `presence:{userId}` | Online presence flag | 30 sec | Heartbeat refresh |

### 8.3 Cache-Control Headers

The following API endpoints already set Cache-Control headers - verify they are correct:

- `GET /api/doctors` - `public, max-age=300, stale-while-revalidate=60` (already set in doctorController)
- `GET /api/doctors/:id` - `public, max-age=600, stale-while-revalidate=120` (already set)

Add Cache-Control to these endpoints:

- `GET /api/programs` (recovery programs list) - `public, max-age=3600` (programs change rarely)
- `GET /api/programs/:id` - `public, max-age=3600`
- `GET /api/health` - `no-store` (health checks must not be cached)
- All authenticated endpoints - `private, no-store` (never cache user-specific data at CDN)

### 8.4 What Must Never Be Cached

- Any endpoint returning user-specific mental health data (moods, journals, chats, assessments)
- Auth endpoints (login, register, logout, OTP)
- Booking creation and payment endpoints
- Admin endpoints
- Crisis-related responses

### 8.5 CDN Configuration (Cloudflare)

- Cache Next.js static assets (`/_next/static/*`) with `Cache-Control: public, max-age=31536000, immutable`
- Cache the landing page (`/`) with a 5-minute edge TTL - it is fully static
- Bypass CDN cache for all `/api/*` routes - API responses must always reach the origin
- Enable Cloudflare's Rocket Loader for deferred JS loading on the landing page
- Enable Brotli compression at the CDN level for all text responses

---

## 9. Load Testing Targets

### 9.1 Existing k6 Scripts

Three k6 scripts already exist:
- `k6-smoke.js` - baseline smoke test
- `k6-load.js` - ramp to 500 VUs, sustained load
- `k6-stress.js` - ramp to 1000 VUs, find breaking point
- `k6-booking-spike.js` - concurrent booking attempts

These scripts are well-structured. The following additions and threshold updates are needed.

### 9.2 Missing Test Scenarios

Add these scenarios to the existing k6 suite:

**Chat load test** - 100 concurrent users sending chat messages. Target: p95 < 5s (AI-bound), error rate < 2%. This test must mock or stub the Gemini API to avoid burning quota during load tests.

**Dashboard load test** - 200 concurrent authenticated users loading the dashboard. Target: p95 < 600ms for the consolidated API endpoint.

**Notification polling test** - 500 concurrent users polling `/api/notifications` every 30 seconds. Target: p95 < 200ms with Redis cache warm.

**Booking spike test** - Already exists in `k6-booking-spike.js`. Verify it tests the full flow: slot check ? booking create ? payment initiate.

### 9.3 Updated Thresholds

Update `k6-load.js` thresholds to match the targets in Section 1:

| Metric | Current Threshold | Target Threshold |
|---|---|---|
| `http_req_duration p(95)` | < 2000ms | < 1500ms (after optimization) |
| `http_req_failed` | < 5% | < 2% |
| `doctor_list_latency p(95)` | < 1000ms | < 500ms |
| `dashboard_latency p(95)` | < 2000ms | < 600ms |
| `login_latency p(95)` | < 1500ms | < 800ms |

### 9.4 Baseline Measurement Protocol

Before any optimization work:

1. Run `k6-smoke.js` against staging - confirm the environment is healthy
2. Run `k6-load.js` at 100 VUs for 5 minutes - record p50, p95, p99 for each endpoint group
3. Run Lighthouse CI on `/`, `/dashboard`, `/doctors`, `/chat` - record LCP, CLS, TBT, TTI
4. Record MongoDB Atlas query performance metrics (slow query log, index usage)
5. Save all baseline numbers in `docs/performance-baseline.md` before making any changes

After each optimization phase, re-run the same tests and compare against baseline.

---

## 10. Performance Tooling

### 10.1 Frontend Tooling

| Tool | Purpose | How to Use |
|---|---|---|
| Lighthouse CI | Core Web Vitals, LCP, CLS, TTI | Run in CI pipeline on every PR targeting main |
| `@next/bundle-analyzer` | Bundle size analysis | `ANALYZE=true next build` |
| React DevTools Profiler | Component render performance | Use in development to find unnecessary re-renders |
| Chrome DevTools Performance tab | Runtime performance, paint, layout | Profile dashboard and chat pages on mobile throttling |
| WebPageTest | Real-device testing, waterfall | Test from India (Mumbai node) on 4G throttling |

### 10.2 Backend Tooling

| Tool | Purpose | How to Use |
|---|---|---|
| k6 | Load and stress testing | Existing scripts in `tests/load/` |
| MongoDB Atlas Performance Advisor | Index recommendations, slow queries | Check weekly in Atlas dashboard |
| MongoDB Atlas Query Profiler | Per-query execution stats | Enable on staging, review slow queries > 100ms |
| Winston + structured logs | Request timing, error rates | Already implemented - add `responseTime` field to every request log |
| `clinic.js` or `0x` | Node.js CPU flame graphs | Use when a specific endpoint is slow and the cause is unclear |

### 10.3 APM (Application Performance Monitoring)

For production, add one of the following APM tools to get continuous visibility:

- **Datadog APM** - best integration with MongoDB Atlas and Node.js. Traces every request end-to-end including DB queries.
- **New Relic** - similar capability, slightly cheaper at low volume.
- **OpenTelemetry + Jaeger** - open source option, more setup required.

At minimum, add response time logging to the existing `requestTracer` middleware: log `method`, `path`, `statusCode`, `responseTimeMs`, and `userId` (if authenticated) for every request. Ship these logs to a log aggregation service (Logtail, Datadog Logs, or CloudWatch).

### 10.4 Real User Monitoring (RUM)

Add Vercel Analytics or a lightweight RUM script to the Next.js frontend to capture real-world Core Web Vitals from actual users in India. This is more representative than synthetic Lighthouse scores.

The Next.js `reportWebVitals` function in `app/layout.tsx` can be used to send CWV metrics to any analytics endpoint without adding a third-party script.

### 10.5 Alerting

Set up alerts for:
- API p95 response time exceeds 3 seconds for 5 consecutive minutes
- Error rate exceeds 5% for any endpoint group
- MongoDB Atlas connection pool utilization exceeds 80%
- Redis memory usage exceeds 80% of allocated
- Gemini API error rate exceeds 20% in a 5-minute window (triggers fallback monitoring)

---

## 11. Phased Rollout Priorities

### Phase 1 - Measure First (Week 1)

Do nothing until baselines are established. No optimization is valid without a before/after comparison.

- Run Lighthouse CI on all key pages, record results
- Run k6-load.js against staging, record p50/p95/p99 per endpoint group
- Enable MongoDB Atlas slow query log (threshold: 100ms), collect for 48 hours
- Add `responseTimeMs` to request logs, deploy to staging, collect for 48 hours
- Document all baselines in `docs/performance-baseline.md`

### Phase 2 - Quick Wins (Week 2)

High-impact, low-risk changes that do not require new infrastructure:

1. Add `.lean()` to all read-only MongoDB queries in controllers and cron jobs
2. Add missing compound indexes (Section 6.1) - run `ensureIndexes.js` after adding to schemas
3. Consolidate dashboard API calls into a single endpoint (eliminates 4 network waterfalls)
4. Add Redis cache for doctor listing (5-min TTL) - requires Redis to be available
5. Scope Socket.io typing events to rooms instead of global broadcast
6. Add `next/image` with explicit dimensions to doctor cards and hero section
7. Move PDF generation to async (202 + polling) - highest single-request impact

### Phase 3 - AI and Chat Performance (Week 3)

- Implement SSE streaming for chat responses (first-token latency improvement)
- Add Redis cache for chat history (reduces MongoDB reads per message)
- Add Redis cache for subscription check (reduces MongoDB reads per message)
- Reduce Gemini per-model timeout from 9s to 6s
- Add model health tracking in Redis to skip degraded models

### Phase 4 - Caching and Socket Infrastructure (Week 4)

- Add Redis adapter to Socket.io (required before any horizontal scaling)
- Move room history from in-memory Map to Redis
- Add Redis cache for notifications (30-second TTL)
- Add Redis cache for booking slots (60-second TTL)
- Add Redis cache for dashboard stats per user (5-minute TTL)
- Move Daily.co room creation to background job (booking flow improvement)

### Phase 5 - Load Testing Validation (Week 5)

- Re-run all k6 scripts against staging with optimizations applied
- Compare against Phase 1 baselines
- Run Lighthouse CI and compare Core Web Vitals
- Update k6 thresholds to reflect new targets (Section 9.3)
- Add missing k6 scenarios (chat load, dashboard load, notification polling)
- Fix any regressions found

### Phase 6 - Bundle and Frontend Polish (Week 6)

- Run bundle analyzer, identify and fix chunks over 200KB gzipped
- Split i18n locale files by route
- Audit and remove unused Lucide icons and date-fns functions
- Enable `experimental.optimizePackageImports` in next.config.js
- Add Cloudinary transformation URLs for doctor photo thumbnails
- Audit and update PWA service worker cache manifest

### Phase 7 - Worker Offloading (Ongoing, Stage 2)

This phase requires BullMQ + Redis worker process - schedule when moving to multi-instance deployment:

- Introduce BullMQ with the queue design from Section 7.4
- Move weekly report emails to `email-queue`
- Move welcome emails to `email-queue`
- Move forum AI screening to `ai-queue`
- Move session analysis to `ai-queue`
- Move monthly reconciliation to `email-queue`
- Separate worker process from API server process

---

## 12. Performance Anti-Patterns to Avoid

These are patterns already present in the codebase that should not be replicated in new code:

- **Waterfall API calls on mount** - the dashboard fires 7+ sequential/parallel API calls. New pages must use consolidated endpoints or parallel fetching from the start.
- **Synchronous external API calls in request handlers** - Daily.co and Razorpay calls block the event loop. All external API calls must have timeouts and should be offloaded where possible.
- **In-memory state for distributed concerns** - the `activeUsers` Map and `roomHistory` Map work for one instance. Any new in-memory state that needs to survive restarts or scale horizontally must go to Redis.
- **Missing `.lean()`** - every new read-only MongoDB query must use `.lean()`.
- **Unbounded queries** - every `find()` must have a `.limit()`. Never query without a limit in production.
- **Polling instead of push** - new features should use Socket.io push for real-time updates, not frontend polling intervals.
- **Blocking cron iterations** - the `setImmediate` yield pattern between cron loop iterations must be maintained in all new cron jobs.

---

*Last updated: April 2026. Re-evaluate after each phase completion and after any significant traffic growth.*
