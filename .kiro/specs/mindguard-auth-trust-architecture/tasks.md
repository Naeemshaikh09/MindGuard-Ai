# Implementation Plan: MindGuard Auth, Doctor Trust and Payment Trust Architecture

## Overview

This plan converts the auth, doctor trust, and payment trust architecture into discrete, ordered coding tasks. Tasks follow the phased implementation order defined in the design: MVP (required before public launch) → Production (post-launch, before 1,000 MAU) → Advanced (future). Each task references the specific source files to modify and the requirements it satisfies.

---

## PHASE 1 — MVP (Required Before Public Launch)

- [ ] 1. Harden JWT token lifetimes
  - [ ] 1.1 Reduce access token expiry to 15 minutes in `authController.js`
    - In `generateToken()`, change `expiresIn` from `'7d'` to `'15m'`
    - Add a separate `generateDoctorToken()` function with `expiresIn: '1h'`
    - Update `doctorAuthController.js` to call `generateDoctorToken()` instead of `generateToken()` for doctor logins and setup-password
    - Ensure dev environments can override via `TOKEN_EXPIRY` env var (e.g. `'7d'` for local dev) so existing dev workflows are not broken
    - _Requirements: 1.4, 2.10, 4.1, 10.2a_

  - [ ]* 1.2 Write unit tests for token lifetime enforcement
    - Verify that a patient access token decoded payload has `exp - iat === 900` (15 min)
    - Verify that a doctor access token decoded payload has `exp - iat === 3600` (1 hr)
    - _Requirements: 1.4, 2.10_

- [ ] 2. Move OTP storage from in-process memory to Redis
  - [ ] 2.1 Add Redis client utility (`utils/redisClient.js`)
    - Create a shared `ioredis` (or `redis`) client module that reads `REDIS_URL` from env
    - Export `get`, `set`, `del`, `incr`, `expire` wrappers with error logging
    - Ensure the client reconnects on failure and does not crash the server on Redis unavailability
    - _Requirements: 1.11, 10.2b_

  - [ ] 2.2 Replace in-process OTP store in `authController.js` with Redis
    - In `sendPhoneOTP`: replace `storeOTP(phone_${cleanPhone}, otp)` with `redis.set(otp:${cleanPhone}, otp, 'EX', 600)`
    - In `verifyPhoneOTP`: replace `verifyOTP(phone_${cleanPhone}, otp)` with `redis.get(otp:${cleanPhone})`, compare, then `redis.del(otp:${cleanPhone})` on success
    - In `requestPasswordReset` / `verifyOTPAndReset`: migrate email OTP storage to Redis keys `otp:email:${userId}` with 600s TTL
    - Remove dependency on `emailService.storeOTP` / `emailService.verifyOTP` for phone and email OTPs
    - _Requirements: 1.11, 1.13, 10.2b_

  - [ ]* 2.3 Write unit tests for Redis OTP storage
    - Verify OTP is stored in Redis with correct key and TTL after `sendPhoneOTP`
    - Verify OTP is deleted from Redis after successful `verifyPhoneOTP`
    - Verify expired OTP returns 400 "OTP invalid or expired"
    - _Requirements: 1.11, 1.13, Property 4_

- [ ] 3. Store refresh token hashes in Redis and delete on logout
  - [ ] 3.1 Store SHA-256 refresh token hash in Redis on login and registration
    - In `authController.js` `register`, `login`, `googleAuth`, `verifyPhoneOTP`: after generating `refreshToken`, compute `sha256(refreshToken)` and store in Redis key `rt:{userId}` with TTL 30 days (2592000s)
    - In `doctorAuthController.js` `doctorLogin`, `setupPassword`, `doctorRegisterAuth`: same pattern
    - _Requirements: 1.19, 4.6, 10.2c_

  - [ ] 3.2 Validate refresh token hash in `refreshToken` endpoint
    - In `authController.js` `refreshToken`: after verifying JWT signature, compute `sha256(token)`, fetch `rt:{userId}` from Redis, compare hashes — return 401 if mismatch
    - On valid match: delete old hash, generate new access token and new refresh token, store new hash in Redis (token rotation)
    - _Requirements: 4.6, 4.7, 10.2c_

  - [ ] 3.3 Delete refresh token hash from Redis on logout
    - In `authController.js` `logout`: after incrementing `tokenVersion`, call `redis.del(rt:${userId})`
    - _Requirements: 1.16, 4.4, 10.2c_

  - [ ]* 3.4 Write property test for refresh token hash round-trip
    - **Property 8: Refresh Token Hash Round-Trip**
    - **Validates: Requirements 4.6, 4.7**
    - For any issued refresh token, SHA-256 hash must be findable in Redis; after rotation, old token must be rejected
    - _Requirements: 4.6, 4.7_

- [ ] 4. Enforce tokenVersion validation in protect middleware
  - [ ] 4.1 Verify tokenVersion is embedded in all issued JWTs
    - Audit `generateToken()` in `authController.js` — confirm `tokenVersion` is passed and included in payload
    - Audit `generateDoctorToken()` (created in task 1.1) — confirm `tokenVersion` is included
    - Audit `doctorAuthController.js` `generateToken` — add `tokenVersion` parameter and embed it
    - _Requirements: 1.17, 4.3, 10.2d_

  - [ ] 4.2 Confirm protect middleware in `authMiddleware.js` rejects mismatched tokenVersion
    - The check `decoded.tokenVersion !== (req.user.tokenVersion || 0)` is already present — verify it covers the case where `decoded.tokenVersion` is `undefined` (old tokens without the field)
    - Add `AuditLog.create({ action: 'SUSPICIOUS_TOKEN_REUSE', userId, ipAddress: req.ip })` on mismatch (currently missing)
    - _Requirements: 1.17, 4.3, 4.12, 10.2d_

  - [ ]* 4.3 Write property test for tokenVersion invalidation
    - **Property 3: tokenVersion Invalidation**
    - **Validates: Requirements 1.15, 1.16, 1.17, 4.3, 4.4, 4.5**
    - After logout or password reset increments tokenVersion, all previously issued JWTs must be rejected with 401
    - _Requirements: 1.15, 1.16, 1.17_

- [ ] 5. Gate devOTP behind NODE_ENV !== 'production'
  - [ ] 5.1 Audit all OTP response paths in `authController.js` for devOTP leakage
    - In `sendPhoneOTP`: the final fallback `return res.json({ devOTP: otp })` must be wrapped in `if (process.env.NODE_ENV !== 'production')`
    - In `requestPasswordReset`: the `devOTP` field in the response must be gated the same way
    - In `requestEmailVerification`: same gate for `devOTP` in response
    - Add a startup assertion in `server.js` that logs a warning if `NODE_ENV === 'production'` and any OTP fallback path could return a devOTP
    - _Requirements: 1.11 (delivery cascade step 4), 10.2e_

  - [ ]* 5.2 Write unit test for devOTP gate
    - Verify that with `NODE_ENV=production`, `sendPhoneOTP` response never contains `devOTP` field
    - Verify that with `NODE_ENV=development`, `devOTP` is present when Twilio is not configured
    - _Requirements: 10.2e_

- [ ] 6. Enforce mandatory 2FA for approved doctors
  - [ ] 6.1 Add `requireVerifiedDoctor` middleware to `authMiddleware.js`
    - Create `requireVerifiedDoctor` middleware: fetch `Doctor.findById(req.user.linkedDoctorId).select('verificationStatus isVerified twoFactorEnabled')`
    - If `verificationStatus !== 'approved'` or `!isVerified`: return 403 with `{ verificationStatus }`
    - If `verificationStatus === 'approved'` and `!twoFactorEnabled`: return 403 `"2FA is required for verified doctors. Please configure TOTP in your settings."`
    - Export `requireVerifiedDoctor` from `authMiddleware.js`
    - _Requirements: 2.5, 2.6, 2.9, 10.2f_

  - [ ] 6.2 Apply `requireVerifiedDoctor` to patient-data routes in `doctorRoutes.js`
    - Add `requireVerifiedDoctor` middleware to all routes that expose patient data: bookings, patient profiles, session tools, payout endpoints
    - Routes that remain accessible without full verification: profile read, verification-status, document resubmit
    - _Requirements: 2.5, 2.9, 10.2f_

- [ ] 7. Enforce mandatory 2FA for all admin accounts
  - [ ] 7.1 Add admin 2FA enforcement to `protect` middleware in `authMiddleware.js`
    - After the tokenVersion check, add: if `req.user.role === 'admin'` and `!req.user.twoFactorEnabled`: return 403 `"Admin accounts must have 2FA configured."`
    - If `req.user.role === 'admin'` and `req.user.twoFactorEnabled`: validate `X-2FA-Token` header using `speakeasy.totp.verify` (already used in `twoFactorController.js`)
    - _Requirements: 2.8, 10.2g_

  - [ ] 7.2 Add admin 8-hour inactivity timeout to `protect` middleware
    - After 2FA check for admin: compare `Date.now() - req.user.lastActiveAt` against 8 hours
    - If exceeded: return 401 `"Admin session timed out. Please log in again."`
    - On valid request: `User.findByIdAndUpdate(userId, { lastActiveAt: Date.now() })` (async, non-blocking)
    - _Requirements: 4.13, 10.3l_

- [ ] 8. Implement doctor verification admin workflow with email notifications
  - [ ] 8.1 Add `verificationHistory` array to `Doctor.js` model
    - Add field: `verificationHistory: [{ status: String, adminId: ObjectId (ref: User), timestamp: Date, notes: String }]`
    - Add field: `registrationExpiryDate: Date` (default: null)
    - Add field: `digilockerVerified: Boolean` (default: false)
    - Add field: `bankDetailsEncrypted: Boolean` (default: false)
    - _Requirements: 5.9, 5.12, 10.2n_

  - [ ] 8.2 Implement Layer 1 approval action in `adminController.js`
    - Add `approveLayer1(req, res)`: set `identityVerification.identityStatus = 'verified'`, set `verificationStatus = 'under_review'`, append to `verificationHistory`, send admin notification email
    - Require admin re-authentication (X-2FA-Token) before this action
    - Log to `AuditLog`: `action: 'verify_doctor_identity'`, `adminId`, `doctorId`, `ipAddress`
    - _Requirements: 5.5, 5.9, 5.14, 9.12_

  - [ ] 8.3 Implement Layer 2 approval action in `adminController.js`
    - Add `approveLayer2(req, res)`: set `credentialVerification.credentialStatus = 'verified'`, append to `verificationHistory`
    - Log to `AuditLog`: `action: 'verify_doctor_credentials'`
    - _Requirements: 5.9, 5.14_

  - [ ] 8.4 Implement full approval (Layer 3) action in `adminController.js`
    - Add `approveDoctor(req, res)`: set `verificationStatus = 'approved'`, `isVerified = true`, `verifiedAt = now`, `platformApproval.adminReviewed = true`, `platformApproval.approvedBy = adminId`, append to `verificationHistory`
    - Send approval email to doctor via `emailService.js`: "Your MindGuard Care application has been approved — next steps: set up 2FA, configure availability, add bank details"
    - Log to `AuditLog`: `action: 'approve_doctor'`
    - _Requirements: 5.6, 5.9, 5.14, 10.2h_

  - [ ] 8.5 Implement rejection action in `adminController.js`
    - Add `rejectDoctor(req, res)`: set `verificationStatus = 'rejected'`, `verificationNotes = reason`, append to `verificationHistory`
    - Send rejection email to doctor with specific reason from `verificationNotes`
    - Log to `AuditLog`: `action: 'reject_doctor'`
    - _Requirements: 5.7, 5.9, 5.14, 10.2h_

  - [ ] 8.6 Implement needs-correction action in `adminController.js`
    - Add `requestCorrection(req, res)`: set `verificationStatus = 'needs_correction'`, `verificationNotes = correctionRequest`, append to `verificationHistory`
    - Send correction-request email to doctor specifying exactly what needs to be corrected
    - Log to `AuditLog`: `action: 'needs_correction_doctor'`
    - _Requirements: 5.8, 5.9, 5.14, 10.2h_

  - [ ] 8.7 Send new-application notification email on doctor registration
    - In `doctorController.js` (or wherever `POST /api/doctors/register` is handled): after `Doctor.create()`, send email to `ADMIN_EMAIL` via `emailService.js`: "New doctor application: {name}, {category}, {registrationNumber}"
    - _Requirements: 5.2, 10.2h_

  - [ ]* 8.8 Write property test for verificationHistory append-only growth
    - **Property 9: verificationHistory Append-Only Growth**
    - **Validates: Requirements 5.9**
    - For N admin verification actions, verificationHistory must have exactly N entries; no existing entry may be modified
    - _Requirements: 5.9_

- [ ] 9. Store doctor documents in private Cloudinary with signed URL access
  - [ ] 9.1 Update document upload in `fileUpload.js` middleware to use `access_mode: authenticated`
    - Modify the Cloudinary upload configuration to set `access_mode: 'authenticated'` and `folder: 'doctor-documents/{doctorId}/'`
    - Store only the Cloudinary `public_id` in `Doctor.documents.{fieldName}` — never the URL
    - _Requirements: 5.11, 9.5, 10.2i_

  - [ ] 9.2 Add signed URL generation endpoint in `adminController.js`
    - Add `GET /api/admin/doctors/:doctorId/documents/:fieldName` handler
    - Require admin re-authentication (X-2FA-Token header) before generating URL
    - Use `cloudinary.utils.private_download_url(public_id, format, { expires_at: Math.floor(Date.now()/1000) + 900 })` to generate a 15-minute signed URL
    - Return only the signed URL — never the raw Cloudinary storage URL
    - Log to `AuditLog`: `action: 'doctor_document_accessed'`, `adminId`, `doctorId`, `fieldName`
    - _Requirements: 5.11, 9.5, 10.2i_

- [ ] 10. Verify Razorpay webhook signature enforcement in production
  - [ ] 10.1 Confirm webhook signature verification is active in `paymentController.js`
    - The `razorpayBookingWebhook` function already checks `RAZORPAY_WEBHOOK_SECRET` — verify the check is not skipped when the secret is set
    - Ensure the webhook route uses `express.raw({ type: 'application/json' })` middleware (not `express.json()`) so the raw body is preserved for HMAC verification
    - Add startup warning in `server.js` if `RAZORPAY_WEBHOOK_SECRET` is not set in production
    - Log invalid signature events to `AuditLog`: `action: 'webhook_invalid_signature'`
    - _Requirements: 7.5, 9.6, 10.2j_

  - [ ]* 10.2 Write property test for webhook signature enforcement
    - **Property 15: Webhook Signature Enforcement**
    - **Validates: Requirements 9.6**
    - Any webhook request with a mismatched HMAC-SHA256 signature must return 400 and must not update booking status
    - _Requirements: 9.6_

- [ ] 11. Verify webhook idempotency via AuditLog
  - [ ] 11.1 Confirm idempotency check is correct in `paymentController.js`
    - The `razorpayBookingWebhook` function already checks `AuditLog.findOne({ action: 'payment_webhook_processed', 'metadata.paymentId': payment.id })` — verify this runs before any state mutation
    - Confirm the idempotency check covers both `payment.authorized` and `payment.captured` events
    - Add idempotency check for `refund.processed` events as well (keyed on `refund.id`)
    - _Requirements: 7.6, 9.7, 10.2k_

  - [ ]* 11.2 Write property test for webhook idempotency
    - **Property 14: Webhook Idempotency**
    - **Validates: Requirements 7.6, 9.7**
    - Processing the same paymentId twice must result in the same final state as processing it once — booking paid exactly once, ledger incremented exactly once
    - _Requirements: 7.6, 9.7_

- [ ] 12. Encrypt bank details with AES-256-GCM
  - [ ] 12.1 Apply encryption to `bankDetails.accountNumber` and `bankDetails.ifscCode` on save
    - In `doctorController.js` (bank details update endpoint): wrap `accountNumber` and `ifscCode` values with `encrypt()` from `utils/encrypt.js` before saving to `Doctor` document
    - Set `bankDetailsEncrypted: true` on the Doctor document after encryption
    - In payout processing functions: call `decrypt()` on these fields before use, and never log or return the decrypted values
    - _Requirements: 8.4, 10.2l_

  - [ ] 12.2 Encrypt bank details snapshot in `Payout` model at creation time
    - When creating a `Payout` record (task 21), encrypt `bankDetailsSnapshot.accountNumber` and `bankDetailsSnapshot.ifscCode` using `encrypt()` before storing
    - _Requirements: 8.4, 10.2l_

  - [ ]* 12.3 Write property test for bank details encryption round-trip
    - **Property 13: Bank Details Encryption Round-Trip**
    - **Validates: Requirements 8.4**
    - `decrypt(encrypt(value))` must return the original value; the stored value must not equal the plaintext
    - _Requirements: 8.4_

- [ ] 13. Implement doctor login lockout (5 attempts, 30-min lockout)
  - [ ] 13.1 Add Redis-based failure counter and lockout to `doctorAuthController.js`
    - At the start of `doctorLogin`: check `redis.get(doctor_lockout:${email})` — if exists, return 423 `"Account locked. Try again in 30 minutes."`
    - On failed password comparison: `redis.incr(doctor_fail:${email})` and `redis.expire(doctor_fail:${email}, 900)` (15-min window)
    - If counter reaches 5: `redis.set(doctor_lockout:${email}, '1', 'EX', 1800)`, send lockout notification email to doctor via `emailService.js`
    - On successful login: `redis.del(doctor_fail:${email})`
    - Log lockout event to `AuditLog`: `action: 'doctor_login_lockout'`, `doctorId`, `ipAddress`
    - _Requirements: 2.7, 10.2m_

  - [ ]* 13.2 Write property test for doctor login lockout
    - **Property 7: Doctor Login Lockout**
    - **Validates: Requirements 2.7**
    - After 5 consecutive failed login attempts, all subsequent attempts must return 423 for 30 minutes
    - _Requirements: 2.7_

- [ ] 14. Checkpoint — Phase 1 complete
  - Ensure all Phase 1 tasks are implemented and tests pass
  - Verify Redis is connected and all Redis key patterns (`rt:`, `otp:`, `doctor_lockout:`, `doctor_fail:`) are functioning
  - Verify `NODE_ENV=production` startup does not expose devOTP in any response
  - Verify doctor documents upload with `access_mode: authenticated` and signed URLs are generated correctly
  - Ensure all tests pass, ask the user if questions arise.


---

## PHASE 2 — Production (Post-Launch, Before 1,000 MAU)

- [ ] 15. Move rate limiting counters from in-process memory to Redis
  - [ ] 15.1 Replace in-process OTP rate limiter with Redis counter in `authController.js`
    - In `sendPhoneOTP`: replace any in-process rate limit map with `redis.incr(otp_rate:${cleanPhone})` and `redis.expire(otp_rate:${cleanPhone}, 900)` (15-min window)
    - If counter > 3: return 429 with `Retry-After` header set to remaining TTL from `redis.ttl(otp_rate:${cleanPhone})`
    - _Requirements: 1.14, 10.3a_

  - [ ] 15.2 Replace in-process login rate limiter with Redis counter
    - Audit `waf.js` and any in-process rate limit maps for login endpoints
    - Replace with Redis-backed counters using the same `incr` + `expire` pattern
    - _Requirements: 10.3a_

  - [ ]* 15.3 Write property test for OTP rate limiting
    - **Property 5: OTP Rate Limiting**
    - **Validates: Requirements 1.14**
    - After 3 OTP requests within a 15-minute window, all subsequent requests must return 429 with Retry-After header
    - _Requirements: 1.14_

- [ ] 16. Implement refresh token rotation
  - [ ] 16.1 Issue new refresh token on every use in `authController.js` `refreshToken`
    - After validating the hash match (task 3.2): delete old `rt:{userId}` from Redis, generate new `refreshToken`, store new hash in Redis with 30-day TTL
    - Return both new `token` (access) and new `refreshToken` in response
    - If old hash does not match: return 401 (replay attack detected), log to `AuditLog`: `action: 'SUSPICIOUS_TOKEN_REUSE'`
    - _Requirements: 4.7, 10.3b_

  - [ ]* 16.2 Write unit test for refresh token rotation
    - Verify that using a refresh token once returns a new refresh token
    - Verify that reusing the same refresh token after rotation returns 401
    - _Requirements: 4.7_

- [ ] 17. Add per-device session tracking in Redis (optional selective logout)
  - [ ] 17.1 Extend refresh token storage to use per-device keys
    - Change Redis key from `rt:{userId}` to `rt:{userId}:{deviceId}` where `deviceId` is a hash of the user-agent + IP (or a client-supplied device identifier)
    - Update login, register, and refresh endpoints to use the per-device key
    - Global logout (task 3.3): use `redis.keys(rt:${userId}:*)` and delete all matching keys
    - Selective logout endpoint: `DELETE /api/auth/sessions/:deviceId` — delete only `rt:{userId}:{deviceId}`
    - _Requirements: 4.8, 4.9, 10.3c_

  - [ ]* 17.2 Write unit tests for per-device session management
    - Verify login on two devices creates two separate Redis keys
    - Verify global logout deletes all device keys
    - Verify selective logout deletes only the specified device key
    - _Requirements: 4.8, 4.9_

- [ ] 18. Implement magic-byte file validation on document uploads
  - [ ] 18.1 Add `file-type` library check in `fileUpload.js` middleware
    - Install `file-type` package
    - After receiving file buffer from multer: `const fileType = await fileTypeFromBuffer(buffer)`
    - Allowed MIME types: `['image/jpeg', 'image/png', 'application/pdf']`
    - If `fileType` is null or not in allowed list: return 400 `"File type not allowed. Upload PDF, JPG, or PNG."`
    - Log rejected uploads to `AuditLog`: `action: 'document_upload_rejected'`, `reason: 'mime_mismatch'`
    - _Requirements: 9.3, 10.3d_

  - [ ]* 18.2 Write unit tests for magic-byte validation
    - Verify that a `.exe` file renamed to `.pdf` is rejected
    - Verify that a valid JPEG is accepted
    - Verify that a valid PDF is accepted
    - _Requirements: 9.3_

- [ ] 19. Integrate ClamAV document malware scanning
  - [ ] 19.1 Add ClamAV scan step in `fileUpload.js` upload pipeline
    - Install `clamscan` or `clamdjs` package
    - After magic-byte validation: scan buffer with ClamAV
    - If infected: return 400 `"File failed security scan. Upload rejected."`, upload to Cloudinary `quarantine/` folder for admin review, log to `AuditLog`: `action: 'malware_detected'`, `doctorId`, `fieldName`
    - If ClamAV is unavailable (not configured): log warning and proceed (non-blocking for MVP, required for production)
    - _Requirements: 9.4, 10.3e_

  - [ ]* 19.2 Write unit tests for malware scan rejection
    - Verify that a file flagged by ClamAV returns 400 and is not uploaded to the main Cloudinary folder
    - Verify that a clean file proceeds through the pipeline
    - _Requirements: 9.4_

- [ ] 20. Implement monthly reconciliation cron with Razorpay API comparison
  - [ ] 20.1 Enhance `startMonthlyReconciliationCron` in `cronJobs.js` to compare against Razorpay
    - The existing cron already sums MongoDB paid bookings — extend it to also query Razorpay API: `razorpay.payments.all({ from: periodStart, to: periodEnd })` with pagination
    - Compare MongoDB sum vs Razorpay captured sum
    - If discrepancy > INR 100: log to `AuditLog`: `action: 'reconciliation_discrepancy'`, `metadata: { mongoSum, razorpaySum, diff }`, and send alert email to `ADMIN_EMAIL`
    - If sums match: log to `AuditLog`: `action: 'reconciliation_passed'`
    - _Requirements: 9.9, 10.3f_

  - [ ]* 20.2 Write unit tests for reconciliation logic
    - Verify discrepancy detection when MongoDB sum differs from Razorpay sum by more than INR 100
    - Verify no alert when sums match
    - _Requirements: 9.9_

- [ ] 21. Implement Payout model and request/approval/completion workflow
  - [ ] 21.1 Create `models/Payout.js`
    - Define schema with fields: `doctorId` (ref: Doctor), `adminId` (ref: User), `amount`, `status` (pending/processing/completed/failed), `initiatedAt`, `processedAt`, `completedAt`, `failureReason`, `bankDetailsSnapshot` (accountNumber encrypted, ifscCode encrypted, accountName, upiId, panNumber), `periodStart`, `periodEnd`, `bookingIds`, `tdsDeducted`, `tdsRate`, `notes`
    - Add indexes: `{ doctorId: 1, status: 1 }`, `{ status: 1, initiatedAt: -1 }`, `{ createdAt: -1 }`
    - _Requirements: 8.7, 10.3g_

  - [ ] 21.2 Implement payout request endpoint in a new `payoutController.js`
    - `POST /api/payouts/request`: require `requireVerifiedDoctor` middleware + 2FA
    - Validate: `verificationStatus === 'approved'`, `pendingPayout > 0`, `pendingPayout >= 500`, bank details or UPI configured, PAN present
    - Create `Payout` record with encrypted bank details snapshot (use `encrypt()` from `utils/encrypt.js`)
    - Set `Doctor.payoutStatus = 'requested'`
    - Log to `AuditLog`: `action: 'payout_requested'`
    - Send notification email to `ADMIN_EMAIL`
    - _Requirements: 8.5, 8.6, 8.7, 10.3g_

  - [ ] 21.3 Implement payout approval endpoint in `adminController.js`
    - `POST /api/admin/payouts/:payoutId/approve`: require admin re-authentication (X-2FA-Token)
    - Update `Payout.status = 'processing'`, set `adminId`, `processedAt`
    - Log to `AuditLog`: `action: 'payout_approved'`, `adminId`, `doctorId`, `amount`
    - _Requirements: 8.7, 9.12, 10.3g_

  - [ ] 21.4 Implement payout completion endpoint in `adminController.js`
    - `POST /api/admin/payouts/:payoutId/complete`: body `{ transactionReference }`
    - Update `Payout.status = 'completed'`, `completedAt`, `transactionReference`
    - Decrement `Doctor.payoutLedger.pendingPayout` by amount, increment `completedPayout`, set `lastPayoutDate`, `lastPayoutAmount`, reset `payoutStatus = 'pending'`
    - Log to `AuditLog`: `action: 'payout_completed'`
    - Send payout statement email to doctor
    - _Requirements: 8.8, 8.9, 8.10, 10.3g_

  - [ ] 21.5 Add monthly payout cycle cron in `cronJobs.js`
    - Schedule: 7th of each month at 09:00 IST
    - Query doctors with `verificationStatus: 'approved'`, `pendingPayout >= 500`, `payoutStatus: 'pending'`
    - For each: create `Payout` record (status: pending), set `Doctor.payoutStatus = 'requested'`
    - Send batch payout list email to admin
    - _Requirements: 8.11, 10.3g_

  - [ ]* 21.6 Write unit tests for payout ledger invariant
    - **Property 12: Payout Ledger Invariant**
    - **Validates: Requirements 7.7, 8.1**
    - After any booking payment: `totalNet + totalCommission === totalGross` for all completed payments
    - _Requirements: 7.7, 8.1_

- [ ] 22. Add registrationExpiryDate and expiry monitoring cron
  - [ ] 22.1 Implement registration expiry monitoring cron in `cronJobs.js`
    - Schedule: daily at 02:00 IST
    - Query: `Doctor.find({ registrationExpiryDate: { $lte: now }, isVerified: true })`
    - For each expired doctor: set `isVerified = false`, append to `verificationHistory` with `status: 'rejected'`, `notes: 'Registration expired'`
    - Send email to doctor: "Your registration has expired — please renew"
    - Send email to admin: "Doctor registration expired: {name}"
    - Log to `AuditLog`: `action: 'doctor_registration_expired'`, `doctorId`
    - _Requirements: 5.13, 10.3h_

  - [ ]* 22.2 Write unit tests for registration expiry logic
    - Verify that a doctor with `registrationExpiryDate` in the past has `isVerified` set to false after cron runs
    - Verify that `verificationHistory` receives a new entry on expiry
    - _Requirements: 5.13_

- [ ] 23. Implement 48-hour stale application alert cron
  - [ ] 23.1 Add stale application alert cron in `cronJobs.js`
    - Schedule: every 6 hours
    - Query: `Doctor.find({ verificationStatus: { $in: ['pending', 'under_review'] }, updatedAt: { $lt: now - 48h } })`
    - If any found: send email to `ADMIN_EMAIL`: "Stale applications requiring review: {count} — {list of names}"
    - _Requirements: 5.10, 10.3i_

- [ ] 24. Add admin re-authentication requirement for sensitive actions
  - [ ] 24.1 Create `requireAdminReauth` middleware in `authMiddleware.js`
    - Check `X-2FA-Token` header: validate TOTP code using `speakeasy.totp.verify` against `req.user.twoFactorSecret`
    - If no 2FA configured: fall back to `X-Admin-Password` header — `bcrypt.compare` against `req.user.password`
    - If neither passes: return 401 `"Re-authentication required for this action"`
    - Log to `AuditLog`: `action: 'admin_reauthenticated'`, `adminId`, `ipAddress`
    - _Requirements: 9.12, 10.3j_

  - [ ] 24.2 Apply `requireAdminReauth` to sensitive admin routes
    - Apply to: `POST /api/admin/payouts/:id/approve`, `POST /api/admin/doctors/:id/approve`, `POST /api/admin/doctors/:id/reject`, `POST /api/admin/export/bulk`, `GET /api/admin/doctors/:id/documents/:fieldName`
    - _Requirements: 9.12, 10.3j_

- [ ] 25. Implement payment failure count tracking and abuse flagging
  - [ ] 25.1 Move payment failure counter from in-process `waf.paymentFailureCounts` to Redis in `paymentController.js`
    - In `razorpayBookingWebhook` `payment.failed` handler: replace `waf.paymentFailureCounts.get/set` with `redis.incr(payment_fail:${bookingId})` and `redis.expire(payment_fail:${bookingId}, 86400)` (24-hour TTL)
    - If counter >= 3: `Booking.findByIdAndUpdate(bookingId, { paymentAbuseFlagged: true })`, log to `AuditLog`: `action: 'payment_abuse_flag'`, send alert email to admin
    - In `createOrder`: check `booking.paymentAbuseFlagged` — if true, return 400 `"Payment attempts blocked for this booking."`
    - _Requirements: 9.8, 10.3k_

  - [ ] 25.2 Add `paymentFailureCount` and `paymentAbuseFlagged` fields to `Booking.js` model
    - Add: `paymentFailureCount: { type: Number, default: 0 }`, `paymentAbuseFlagged: { type: Boolean, default: false }`
    - Also add: `razorpayOrderId: String`, `couponCode: String`, `discountAmount: Number`, `gstAmount: Number`, `totalAmount: Number`
    - _Requirements: 9.8, 7.3_

  - [ ]* 25.3 Write unit tests for payment abuse detection
    - Verify that 3 payment failures set `paymentAbuseFlagged: true` on the booking
    - Verify that a flagged booking's `createOrder` returns 400
    - _Requirements: 9.8_

- [ ] 26. Add admin 8-hour inactivity timeout (if not already complete from task 7.2)
  - [ ] 26.1 Verify `lastActiveAt` is updated on every admin request in `protect` middleware
    - Confirm the async `User.findByIdAndUpdate(userId, { lastActiveAt: Date.now() })` call is in place for admin users
    - Confirm the 8-hour check `(Date.now() - lastActiveAt) > 8 * 3600 * 1000` returns 401 correctly
    - _Requirements: 4.13, 10.3l_

- [ ] 27. Checkpoint — Phase 2 complete
  - Ensure all Phase 2 tasks are implemented and tests pass
  - Verify Redis-backed rate limiting is working for OTP and login endpoints
  - Verify refresh token rotation is functioning (old token rejected after use)
  - Verify Payout model and workflow are end-to-end functional
  - Verify monthly reconciliation cron compares against Razorpay API
  - Ensure all tests pass, ask the user if questions arise.


---

## PHASE 3 — Advanced (Future)

- [ ]* 28. DigiLocker OAuth integration for automated document verification
  - [ ]* 28.1 Create DigiLocker OAuth callback route and controller
    - Create `controllers/digilockerController.js` with `initiateOAuth` and `handleCallback` functions
    - `initiateOAuth`: redirect doctor to DigiLocker OAuth URL with `client_id`, `redirect_uri`, `scope=aadhaar,pan,degree`
    - `handleCallback`: exchange authorization code for access token, fetch digitally signed XML documents from DigiLocker API
    - Verify XML signature against NIC public key
    - Auto-approve relevant sub-checks: Aadhaar XML → `identityVerification.aadhaarSubmitted = true`, `digilockerVerified = true`; PAN → `identityVerification.panSubmitted = true`; degree (ABC) → `credentialVerification.degreeVerified = true`
    - Never store raw Aadhaar number — store only verification result
    - _Requirements: 6.1, 6.2, 6.4, 6.5, 6.7, 10.4a_

  - [ ]* 28.2 Add `digilockerVerified` sub-field flags to Doctor model
    - Add `digilockerVerified` boolean flags to `identityVerification` and `credentialVerification` sub-documents to distinguish DigiLocker-verified items from manually reviewed items
    - _Requirements: 6.7, 10.4a_

- [ ]* 29. Automated RCI registry cross-reference
  - [ ]* 29.1 Implement RCI registration number validation in `doctorController.js`
    - Add a background check on doctor registration: query RCI public registry (API or scraping) with the submitted `registrationNumber`
    - If number cannot be verified: set a `registryCheckFailed: true` flag on the Doctor document and notify admin for enhanced manual review
    - Log result to `AuditLog`: `action: 'rci_registry_check'`, `doctorId`, `result`
    - _Requirements: 9.2, 10.4b_

- [ ]* 30. Face-match service for selfie-to-ID verification
  - [ ]* 30.1 Integrate face-match API in document upload pipeline
    - After selfie upload: call a face-match service (e.g., AWS Rekognition or equivalent) to compare selfie against government ID photo
    - Store match confidence score on `identityVerification.selfieMatchScore`
    - Flag low-confidence matches for admin review
    - _Requirements: 6.3, 10.4c_

- [ ]* 31. Automated payout via Razorpay Payouts API
  - [ ]* 31.1 Implement automated payout processing in `payoutController.js`
    - Replace manual bank transfer step with Razorpay Payouts API call: `razorpay.payouts.create({ account_number, fund_account_id, amount, currency, mode: 'NEFT' })`
    - Decrypt bank details immediately before API call, discard after
    - Handle Razorpay Payouts webhook for payout status updates (processed, failed)
    - _Requirements: 10.4d_

  - [ ]* 31.2 Implement TDS calculation and Form 16A generation
    - Track cumulative annual earnings per doctor in `payoutLedger`
    - When annual earnings exceed INR 50,000: apply 10% TDS deduction on subsequent payouts
    - Store `tdsDeducted` and `tdsRate` on each `Payout` record
    - Generate Form 16A PDF using `pdfGenerator.js` at year-end for each doctor with TDS deducted
    - _Requirements: 8.3, 10.4e_

- [ ]* 32. Per-device refresh token management for granular session control
  - [ ]* 32.1 Migrate to per-device Redis key structure for refresh tokens
    - Change Redis key from `rt:{userId}` to `rt:{userId}:{deviceId}` (already scaffolded in task 17)
    - Add `GET /api/auth/sessions` endpoint: list all active device sessions for the current user
    - Add `DELETE /api/auth/sessions/:deviceId` endpoint: revoke a specific device session
    - Global logout continues to delete all `rt:{userId}:*` keys
    - _Requirements: 4.9, 10.4g_

---

## Notes

- Tasks marked with `*` are optional and can be skipped for faster delivery
- Phase 1 tasks are required before any public launch
- Phase 2 tasks are required before scaling beyond 1,000 MAU
- Phase 3 tasks are future enhancements — document as planned, implement when scale or regulatory requirements demand
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties defined in the design document
- Unit tests validate specific examples and edge cases
- Checkpoints ensure incremental validation at phase boundaries
- All Redis key patterns are defined in the design document's Redis Key Namespace Summary
- The `utils/redisClient.js` module created in task 2.1 is a shared dependency for tasks 3, 5, 13, 15, 16, 17, 25
