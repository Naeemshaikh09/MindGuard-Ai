# MindGuard AI — Final Database Schema Blueprint

> Documentation only. No code. No Mongoose models. No API design.
> This is the canonical data foundation for all implementation work.

---

## PART 1 — CORE USER & AUTH ENTITIES

---

### 1.1 Collection: `users`

Purpose: Stores all patient/end-user accounts. Central identity record.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| name | String | Display name | Medium |
| email | String | Login identity | High |
| phone | String | Optional contact / 2FA | High |
| passwordHash | String | Bcrypt hash | Critical — never expose |
| role | Enum: user/admin/developer | Access control | Medium |
| isVerified | Boolean | Email verified | Low |
| isActive | Boolean | Account status | Low |
| avatarUrl | String | Profile photo (object storage URL) | Low |
| preferredLanguage | String | i18n preference | Low |
| timezone | String | Scheduling context | Low |
| onboardingCompleted | Boolean | Onboarding gate | Low |
| subscriptionId | ObjectId → subscriptions | Active plan | Medium |
| twoFactorEnabled | Boolean | 2FA status | Medium |
| twoFactorSecret | String (encrypted) | TOTP secret | Critical |
| consentGiven | Boolean | GDPR/data consent | High |
| consentTimestamp | Date | When consent was given | High |
| lastLoginAt | Date | Activity tracking | Medium |
| createdAt | Date | Audit | Low |
| updatedAt | Date | Audit | Low |
| deletedAt | Date (soft delete) | GDPR erasure | High |

Privacy: email, phone, passwordHash, twoFactorSecret are private. avatarUrl and name can be semi-public.

Relationships:
- 1:1 with subscriptions
- 1:many with bookings, moodLogs, journalEntries, chatSessions, assessments, consentLogs, notifications

MVP: All fields above required now.
Later: Add `referralCode`, `institutionId` for B2B expansion.

---

### 1.2 Collection: `authTokens`

Purpose: Tracks refresh tokens, password reset tokens, email verification tokens. Keeps auth state out of the user document.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Token owner | High |
| tokenHash | String | Hashed token value | Critical |
| type | Enum: refresh/reset/verify/2fa | Token purpose | Medium |
| expiresAt | Date | TTL | Medium |
| usedAt | Date | One-time use tracking | Medium |
| ipAddress | String | Issued from | Medium |
| userAgent | String | Device context | Low |
| createdAt | Date | Audit | Low |

Privacy: tokenHash is critical — store only the hash, never the raw token.

Relationships:
- Many:1 with users

MVP: Required now.
Later: Add device fingerprint for advanced session management.

Indexing: `{ userId, type, expiresAt }` compound index. TTL index on `expiresAt`.

---

### 1.3 Collection: `doctors`

Purpose: Stores verified mental health professional profiles. Separate from users — doctors have a distinct auth flow and verification lifecycle.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| name | String | Display name | Low (public) |
| email | String | Login identity | High |
| passwordHash | String | Bcrypt hash | Critical |
| phone | String | Contact | High |
| role | Enum: doctor | Fixed | Low |
| isVerified | Boolean | Admin-approved | Medium |
| verificationStatus | Enum: pending/approved/rejected/suspended | Lifecycle | Medium |
| specializations | [String] | Searchable expertise | Low (public) |
| languages | [String] | Filter support | Low (public) |
| bio | String | Profile text | Low (public) |
| profilePhotoUrl | String | Object storage URL | Low (public) |
| yearsOfExperience | Number | Profile display | Low (public) |
| consultationFee | Number | Booking pricing | Low (public) |
| availabilitySlots | [Object] | Scheduling | Low |
| rating | Number | Computed average | Low (public) |
| totalReviews | Number | Computed count | Low (public) |
| licenseNumber | String (encrypted) | Verification | Critical |
| licenseCountry | String | Jurisdiction | Medium |
| bankAccountRef | String (encrypted ref) | Payout | Critical |
| twoFactorEnabled | Boolean | 2FA status | Medium |
| twoFactorSecret | String (encrypted) | TOTP | Critical |
| lastLoginAt | Date | Activity | Medium |
| createdAt | Date | Audit | Low |
| updatedAt | Date | Audit | Low |
| deletedAt | Date | Soft delete | High |

Privacy: passwordHash, licenseNumber, bankAccountRef, twoFactorSecret are critical. Public fields: name, bio, specializations, languages, rating, profilePhotoUrl.

Relationships:
- 1:many with doctorDocuments, bookings, doctorVerificationLogs, sessionSummaries, directMessages

MVP: All fields above required now.
Later: Add `institutionAffiliation`, `videoCallPreference`, `payoutSchedule`.

---

### 1.4 Collection: `doctorDocuments`

Purpose: Stores uploaded verification documents (license, degree, ID). Files live in object storage; this collection stores metadata and status.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| doctorId | ObjectId → doctors | Owner | High |
| documentType | Enum: license/degree/nationalId/other | Classification | Medium |
| fileUrl | String | Object storage URL | Critical |
| fileName | String | Original filename | Medium |
| mimeType | String | File type | Low |
| fileSize | Number | Storage tracking | Low |
| uploadedAt | Date | Audit | Medium |
| reviewedAt | Date | Admin action | Medium |
| reviewedBy | ObjectId → users (admin) | Accountability | Medium |
| status | Enum: pending/approved/rejected | Verification state | Medium |
| rejectionReason | String | Feedback to doctor | Medium |

Privacy: fileUrl is critical — must be signed/private URLs only, never public.

Relationships:
- Many:1 with doctors
- Referenced in doctorVerificationLogs

MVP: Required now.
Later: Add expiry tracking for license renewal reminders.

---

### 1.5 Collection: `doctorVerificationLogs`

Purpose: Immutable audit trail of every admin action taken on a doctor's verification status.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| doctorId | ObjectId → doctors | Subject | Medium |
| adminId | ObjectId → users | Actor | Medium |
| action | Enum: approved/rejected/suspended/reinstated | What happened | Medium |
| previousStatus | String | Before state | Medium |
| newStatus | String | After state | Medium |
| reason | String | Admin notes | Medium |
| documentIds | [ObjectId] → doctorDocuments | Reviewed docs | Medium |
| createdAt | Date | Immutable timestamp | High |

Privacy: Medium overall. Immutable — no updates or deletes allowed.

Relationships:
- Many:1 with doctors
- Many:1 with users (admin)

MVP: Required now.

---

---

## PART 2 — BOOKINGS, PAYMENTS & INVOICES

---

### 2.1 Collection: `bookings`

Purpose: Core transactional record linking a user to a doctor for a scheduled session.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Patient | Medium |
| doctorId | ObjectId → doctors | Provider | Medium |
| scheduledAt | Date | Session time | Medium |
| durationMinutes | Number | Session length | Low |
| status | Enum: pending/confirmed/cancelled/completed/no-show | Lifecycle | Medium |
| sessionType | Enum: video/audio/chat | Modality | Low |
| roomId | String | Daily.co room reference | Medium |
| consultationFee | Number | Fee at time of booking | Medium |
| couponId | ObjectId → coupons | Applied discount | Low |
| discountAmount | Number | Computed discount | Low |
| finalAmount | Number | Charged amount | Medium |
| paymentId | ObjectId → payments | Payment record | Medium |
| intakeFormId | ObjectId → intakeForms | Pre-session intake | Medium |
| sessionSummaryId | ObjectId → sessionSummaries | Post-session notes | Medium |
| cancelledAt | Date | Cancellation time | Low |
| cancellationReason | String | Context | Low |
| cancelledBy | Enum: user/doctor/admin | Actor | Low |
| reminderSent | Boolean | Notification tracking | Low |
| createdAt | Date | Audit | Low |
| updatedAt | Date | Audit | Low |

Privacy: userId and doctorId linkage is sensitive in healthcare context. finalAmount is medium.

Relationships:
- Many:1 with users, doctors
- 1:1 with payments, sessionSummaries, intakeForms
- Many:1 with coupons

MVP: All fields required now.
Later: Add `recurringBookingId` for repeat session scheduling.

Indexing: `{ userId, status }`, `{ doctorId, scheduledAt }`, `{ status, scheduledAt }`.

---

### 2.2 Collection: `payments`

Purpose: Records every payment transaction. Linked to a booking. Stores gateway references, not raw card data.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| bookingId | ObjectId → bookings | Context | Medium |
| userId | ObjectId → users | Payer | High |
| doctorId | ObjectId → doctors | Payee | High |
| amount | Number | Charged amount | Medium |
| currency | String | e.g. USD, NGN | Low |
| status | Enum: pending/completed/failed/refunded | State | Medium |
| gateway | Enum: stripe/paystack/flutterwave | Provider | Low |
| gatewayTransactionId | String | External reference | Medium |
| gatewayResponse | Object | Raw gateway payload | High — store encrypted |
| refundAmount | Number | If refunded | Medium |
| refundedAt | Date | Refund timestamp | Medium |
| refundReason | String | Context | Low |
| invoiceId | ObjectId → invoices | Invoice link | Low |
| createdAt | Date | Audit | Low |
| updatedAt | Date | Audit | Low |

Privacy: gatewayResponse should be encrypted at rest. Never store raw card numbers or CVVs — gateway handles tokenization.

Relationships:
- 1:1 with bookings
- 1:1 with invoices
- Many:1 with users, doctors

MVP: Required now.
Later: Add `payoutId` when doctor payout system is built.

Indexing: `{ userId, status }`, `{ gatewayTransactionId }` unique, `{ bookingId }`.

---

### 2.3 Collection: `invoices`

Purpose: Formal billing record generated after a completed payment. Used for PDF generation and user download.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| invoiceNumber | String | Human-readable ID | Low |
| bookingId | ObjectId → bookings | Context | Medium |
| userId | ObjectId → users | Billed to | High |
| doctorId | ObjectId → doctors | Service provider | Medium |
| lineItems | [Object] | Service breakdown | Medium |
| subtotal | Number | Before discount | Low |
| discountAmount | Number | Coupon applied | Low |
| taxAmount | Number | If applicable | Low |
| totalAmount | Number | Final billed | Medium |
| currency | String | Currency code | Low |
| pdfUrl | String | Object storage URL | Medium |
| issuedAt | Date | Invoice date | Low |
| createdAt | Date | Audit | Low |

Privacy: pdfUrl should be a signed URL. userId linkage is sensitive.

Relationships:
- 1:1 with payments, bookings
- Many:1 with users, doctors

MVP: Required now.
Later: Add VAT/tax fields for regional compliance.

---

### 2.4 Collection: `coupons`

Purpose: Discount codes applicable at booking checkout.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| code | String | Unique coupon code | Low |
| discountType | Enum: percent/fixed | Calculation type | Low |
| discountValue | Number | Amount or % | Low |
| maxUses | Number | Usage cap | Low |
| usedCount | Number | Current usage | Low |
| expiresAt | Date | Validity | Low |
| isActive | Boolean | Toggle | Low |
| createdBy | ObjectId → users (admin) | Accountability | Low |
| createdAt | Date | Audit | Low |

Privacy: Low overall.

MVP: Required now.

Indexing: `{ code }` unique index.

---

### 2.5 Collection: `intakeForms`

Purpose: Pre-session questionnaire filled by the user before a booking. Gives the doctor context.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| bookingId | ObjectId → bookings | Context | High |
| userId | ObjectId → users | Author | High |
| doctorId | ObjectId → doctors | Recipient | High |
| responses | [Object] | Q&A pairs | High — PHI |
| submittedAt | Date | Timestamp | Medium |
| createdAt | Date | Audit | Low |

Privacy: responses are Protected Health Information (PHI). Encrypt at rest. Access restricted to the linked doctor and user only.

MVP: Required now.

---

---

## PART 3 — AI CHAT, ASSESSMENTS & MENTAL HEALTH TRACKING

---

### 3.1 Collection: `chatSessions`

Purpose: Groups a sequence of AI chat messages into a single conversation session. One session per user per conversation thread.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Owner | High |
| title | String | Auto-generated or user-set | Low |
| status | Enum: active/ended/archived | Lifecycle | Low |
| messageCount | Number | Denormalized count | Low |
| lastMessageAt | Date | Recency sorting | Low |
| crisisDetected | Boolean | Safety flag | High |
| crisisKeywords | [String] | Matched terms | High — PHI |
| endedAt | Date | Session close | Low |
| createdAt | Date | Audit | Low |

Privacy: crisisDetected and crisisKeywords are highly sensitive PHI. Access restricted to user and authorized admin/clinical staff only.

Relationships:
- 1:many with chatMessages
- Many:1 with users

MVP: Required now.
Later: Add `sessionType: enum: ai/group` for future group chat support.

Indexing: `{ userId, status }`, `{ userId, lastMessageAt }`.

---

### 3.2 Collection: `chatMessages`

Purpose: Individual messages within a chat session. High-volume collection.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| sessionId | ObjectId → chatSessions | Parent session | High |
| userId | ObjectId → users | Owner | High |
| role | Enum: user/assistant | Message source | Low |
| content | String | Message text | High — PHI |
| contentEncrypted | Boolean | Encryption flag | Medium |
| crisisFlag | Boolean | Per-message safety | High |
| tokensUsed | Number | AI cost tracking | Low |
| modelUsed | String | e.g. gemini-pro | Low |
| createdAt | Date | Timestamp | Low |

Privacy: content is PHI. Encrypt at rest. Never expose in logs or analytics pipelines without anonymization.

Relationships:
- Many:1 with chatSessions

MVP: Required now.
Later: Add `attachmentUrl` for voice/image message support.

Indexing: `{ sessionId, createdAt }`. Archive messages older than 12 months to cold storage.

Hot/Cold: This is the highest-volume collection. Messages older than 90 days move to cold tier. Keep only last 30 days hot.

---

### 3.3 Collection: `assessments`

Purpose: Stores completed mental health assessment results (PHQ-9, GAD-7, custom screeners).

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Subject | High |
| assessmentType | Enum: PHQ9/GAD7/custom/onboarding | Type | Medium |
| responses | [Object] | Question + answer pairs | High — PHI |
| totalScore | Number | Computed score | High |
| severityLevel | Enum: minimal/mild/moderate/severe | Clinical label | High |
| recommendations | [String] | AI-generated suggestions | High |
| completedAt | Date | Timestamp | Medium |
| createdAt | Date | Audit | Low |

Privacy: All fields except assessmentType and completedAt are PHI. Encrypt responses at rest.

Relationships:
- Many:1 with users
- May trigger careRecommendations

MVP: Required now.
Later: Add `linkedBookingId` to associate assessments with specific sessions.

Indexing: `{ userId, assessmentType, completedAt }`.

---

### 3.4 Collection: `moodLogs`

Purpose: Daily mood check-ins. High-frequency, lightweight records.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Owner | High |
| score | Number (1–10) | Mood rating | Medium |
| emotions | [String] | Tagged feelings | Medium |
| note | String | Optional free text | High |
| loggedAt | Date | When recorded | Low |
| createdAt | Date | Audit | Low |

Privacy: note is PHI. score and emotions are medium sensitivity.

Relationships:
- Many:1 with users

MVP: Required now.

Indexing: `{ userId, loggedAt }`. TTL or archive logs older than 2 years.

Hot/Cold: Recent 90 days hot. Older data cold for trend analytics.

---

### 3.5 Collection: `journalEntries`

Purpose: Private long-form text entries written by users. Highest sensitivity in the platform.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Author | Critical |
| title | String | Entry heading | High |
| content | String | Full journal text | Critical — PHI |
| contentEncrypted | Boolean | Encryption flag | Critical |
| mood | String | Associated mood tag | Medium |
| tags | [String] | User-defined labels | Low |
| isPrivate | Boolean | Always true for now | Critical |
| wordCount | Number | Analytics | Low |
| createdAt | Date | Timestamp | Low |
| updatedAt | Date | Audit | Low |
| deletedAt | Date | Soft delete | High |

Privacy: content is the most sensitive field on the platform. Must be encrypted at rest with user-specific keys where possible. Never accessible to doctors, admins, or AI without explicit user consent.

Relationships:
- Many:1 with users

MVP: Required now.
Later: Add `sharedWithDoctorId` for optional sharing with therapist.

Indexing: `{ userId, createdAt }`.

---

### 3.6 Collection: `sessionSummaries`

Purpose: Post-session notes and AI-generated summaries after a completed doctor booking.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| bookingId | ObjectId → bookings | Context | High |
| userId | ObjectId → users | Patient | High |
| doctorId | ObjectId → doctors | Author | High |
| doctorNotes | String | Clinical notes | Critical — PHI |
| aiSummary | String | AI-generated recap | High — PHI |
| followUpRecommended | Boolean | Clinical flag | High |
| followUpNotes | String | Next steps | High |
| prescriptionNotes | String | If applicable | Critical |
| pdfUrl | String | Object storage URL | High |
| createdAt | Date | Audit | Low |

Privacy: doctorNotes and prescriptionNotes are critical PHI. pdfUrl must be signed URL. Access restricted to the linked user and doctor only.

Relationships:
- 1:1 with bookings
- Many:1 with users, doctors

MVP: Required now.
Later: Add `sharedWithUser` flag for controlled release to patient.

---

### 3.7 Collection: `careRecommendations`

Purpose: AI or doctor-generated care path suggestions based on assessment results or session outcomes.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Recipient | High |
| sourceType | Enum: ai/doctor/assessment | Origin | Medium |
| sourceId | ObjectId | Ref to assessment or booking | Medium |
| recommendations | [Object] | Structured suggestions | High |
| status | Enum: active/dismissed/completed | User action | Low |
| createdAt | Date | Audit | Low |
| updatedAt | Date | Audit | Low |

Privacy: recommendations content is PHI.

MVP: Required now.

---

---

## PART 4 — NOTIFICATIONS, CONSENT, AUDIT & REPORTS

---

### 4.1 Collection: `notifications`

Purpose: In-app and push notification records for users and doctors.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| recipientId | ObjectId | User or doctor | Medium |
| recipientType | Enum: user/doctor | Routing | Low |
| type | Enum: booking/reminder/crisis/system/message/payment | Category | Low |
| title | String | Notification heading | Low |
| body | String | Notification text | Medium |
| isRead | Boolean | Read state | Low |
| readAt | Date | Timestamp | Low |
| actionUrl | String | Deep link | Low |
| channel | Enum: inApp/push/email/sms/whatsapp | Delivery method | Low |
| deliveryStatus | Enum: pending/sent/failed | Tracking | Low |
| createdAt | Date | Audit | Low |

Privacy: body may reference PHI indirectly (e.g. "Your session summary is ready"). Keep body generic where possible.

Relationships:
- Many:1 with users or doctors

MVP: Required now.
Later: Add `batchId` for bulk notification campaigns.

Indexing: `{ recipientId, isRead, createdAt }`. TTL index to auto-delete after 90 days.

---

### 4.2 Collection: `consentLogs`

Purpose: Immutable record of every consent action taken by a user. Required for GDPR/HIPAA compliance.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Subject | High |
| consentType | Enum: dataProcessing/marketing/sharing/terms/cookies | Category | Medium |
| action | Enum: granted/revoked | What happened | High |
| version | String | Policy version at time of consent | Medium |
| ipAddress | String | Source IP | Medium |
| userAgent | String | Device context | Low |
| createdAt | Date | Immutable timestamp | Critical |

Privacy: Immutable — no updates or deletes. createdAt is legally significant.

Relationships:
- Many:1 with users

MVP: Required now.

Indexing: `{ userId, consentType }`.

---

### 4.3 Collection: `auditLogs`

Purpose: Platform-wide immutable log of all significant actions by users, doctors, and admins. Security and compliance backbone.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| actorId | ObjectId | Who performed the action | Medium |
| actorType | Enum: user/doctor/admin/system | Actor category | Medium |
| action | String | e.g. LOGIN, DELETE_ACCOUNT, APPROVE_DOCTOR | Medium |
| targetType | String | e.g. User, Booking, Doctor | Low |
| targetId | ObjectId | Affected record | Medium |
| metadata | Object | Additional context | Medium |
| ipAddress | String | Source IP | Medium |
| userAgent | String | Device | Low |
| createdAt | Date | Immutable timestamp | High |

Privacy: Immutable. No updates or deletes. Retain for minimum 2 years for compliance.

Relationships:
- References any collection via targetType + targetId polymorphic pattern

MVP: Required now.

Indexing: `{ actorId, action, createdAt }`, `{ targetType, targetId }`.

Hot/Cold: Logs older than 6 months move to cold/archive tier. Keep queryable via admin tools.

---

### 4.4 Collection: `reports`

Purpose: Abuse and safety reports filed by users against forum posts, doctors, or other users.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| reporterId | ObjectId → users | Who filed | High |
| targetType | Enum: forumPost/forumComment/doctor/user | What was reported | Medium |
| targetId | ObjectId | Reported entity | Medium |
| reason | Enum: spam/harassment/misinformation/inappropriate/other | Category | Medium |
| description | String | Reporter's details | Medium |
| status | Enum: pending/reviewed/actioned/dismissed | Admin state | Medium |
| reviewedBy | ObjectId → users (admin) | Admin actor | Medium |
| reviewedAt | Date | Action timestamp | Medium |
| adminNotes | String | Internal notes | Medium |
| createdAt | Date | Audit | Low |

Privacy: reporterId is sensitive — reporters should remain anonymous to the reported party.

Relationships:
- Many:1 with users (reporter)
- Polymorphic reference to forumPosts, doctors, users

MVP: Required now.

Indexing: `{ status, createdAt }`, `{ targetType, targetId }`.

---

---

## PART 5 — SUBSCRIPTIONS, RECOVERY PROGRAMS & COMMUNITY

---

### 5.1 Collection: `subscriptions`

Purpose: Tracks a user's active plan, billing cycle, and entitlements.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Owner | High |
| plan | Enum: free/basic/pro/enterprise | Tier | Medium |
| status | Enum: active/cancelled/expired/trialing/past_due | State | Medium |
| billingCycle | Enum: monthly/annual | Frequency | Low |
| currentPeriodStart | Date | Billing window | Low |
| currentPeriodEnd | Date | Expiry | Low |
| cancelledAt | Date | Cancellation | Low |
| gatewaySubscriptionId | String | External reference | Medium |
| gateway | Enum: stripe/paystack/flutterwave | Provider | Low |
| trialEndsAt | Date | Trial window | Low |
| features | [String] | Entitlement list | Low |
| createdAt | Date | Audit | Low |
| updatedAt | Date | Audit | Low |

Privacy: Medium overall. gatewaySubscriptionId is medium — don't expose in client responses.

Relationships:
- 1:1 with users

MVP: Required now.
Later: Add `institutionId` for B2B seat-based billing.

Indexing: `{ userId }` unique, `{ status, currentPeriodEnd }`.

---

### 5.2 Collection: `recoveryPrograms`

Purpose: Structured multi-step wellness programs (e.g. "30-Day Anxiety Relief"). Admin-created content.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| title | String | Program name | Low (public) |
| description | String | Overview | Low (public) |
| category | Enum: anxiety/depression/stress/sleep/general | Type | Low |
| durationDays | Number | Program length | Low |
| steps | [Object] | Ordered content steps | Low |
| thumbnailUrl | String | Object storage URL | Low |
| isPublished | Boolean | Visibility | Low |
| createdBy | ObjectId → users (admin) | Author | Low |
| createdAt | Date | Audit | Low |
| updatedAt | Date | Audit | Low |

Privacy: Low — this is content, not user data.

Relationships:
- 1:many with userProgramProgress

MVP: Required now.

---

### 5.3 Collection: `userProgramProgress`

Purpose: Tracks each user's progress through a recovery program.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| userId | ObjectId → users | Participant | High |
| programId | ObjectId → recoveryPrograms | Program | Low |
| enrolledAt | Date | Start date | Low |
| completedSteps | [Number] | Step indices done | Medium |
| currentStep | Number | Active step | Low |
| completedAt | Date | Finish date | Low |
| status | Enum: active/completed/dropped | State | Low |
| createdAt | Date | Audit | Low |
| updatedAt | Date | Audit | Low |

Privacy: userId linkage is medium. Progress data is not PHI but is personal.

Relationships:
- Many:1 with users, recoveryPrograms

MVP: Required now.

Indexing: `{ userId, programId }` compound unique, `{ userId, status }`.

---

### 5.4 Collection: `forumPosts`

Purpose: Community discussion posts. Semi-public content with moderation controls.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| authorId | ObjectId → users | Author | Medium |
| title | String | Post heading | Low |
| content | String | Post body | Medium |
| category | String | Topic tag | Low |
| tags | [String] | Search labels | Low |
| isAnonymous | Boolean | Hide author identity | High |
| status | Enum: active/flagged/removed/locked | Moderation | Medium |
| upvotes | Number | Engagement | Low |
| commentCount | Number | Denormalized | Low |
| reportCount | Number | Safety signal | Medium |
| pinnedAt | Date | Admin pin | Low |
| createdAt | Date | Audit | Low |
| updatedAt | Date | Audit | Low |
| deletedAt | Date | Soft delete | Medium |

Privacy: When isAnonymous is true, authorId must never be exposed in API responses. Enforce at query layer.

Relationships:
- Many:1 with users
- 1:many with forumComments
- Referenced in reports

MVP: Required now.

Indexing: `{ category, status, createdAt }`, `{ authorId }`.

---

### 5.5 Collection: `forumComments`

Purpose: Replies to forum posts.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| postId | ObjectId → forumPosts | Parent post | Low |
| authorId | ObjectId → users | Author | Medium |
| content | String | Comment text | Medium |
| isAnonymous | Boolean | Hide identity | High |
| status | Enum: active/flagged/removed | Moderation | Medium |
| upvotes | Number | Engagement | Low |
| reportCount | Number | Safety signal | Medium |
| createdAt | Date | Audit | Low |
| deletedAt | Date | Soft delete | Medium |

Privacy: Same anonymous rule as forumPosts — never expose authorId when isAnonymous is true.

Relationships:
- Many:1 with forumPosts, users

MVP: Required now.

Indexing: `{ postId, createdAt }`.

---

### 5.6 Collection: `directMessages` (future-ready)

Purpose: Private messaging between a user and their booked doctor. Scoped strictly to confirmed booking relationships.

| Field | Type | Purpose | Sensitivity |
|---|---|---|---|
| _id | ObjectId | Primary key | — |
| bookingId | ObjectId → bookings | Scoping context | High |
| senderId | ObjectId | Author | High |
| senderType | Enum: user/doctor | Role | Medium |
| recipientId | ObjectId | Receiver | High |
| content | String | Message text | Critical — PHI |
| contentEncrypted | Boolean | Encryption flag | Critical |
| isRead | Boolean | Read state | Low |
| readAt | Date | Timestamp | Low |
| createdAt | Date | Audit | Low |

Privacy: content is PHI. Must be encrypted at rest. Access strictly limited to the two parties in the booking.

MVP: Schema defined now, implementation deferred to post-MVP.

Indexing: `{ bookingId, createdAt }`, `{ senderId, recipientId }`.

---

---

## PART 6 — RELATIONSHIPS, STORAGE STRATEGY & SENSITIVE DATA HANDLING

---

### 6.1 Relationship Model

```
users
  ├── 1:1  → subscriptions
  ├── 1:many → bookings
  ├── 1:many → chatSessions → chatMessages
  ├── 1:many → assessments
  ├── 1:many → moodLogs
  ├── 1:many → journalEntries
  ├── 1:many → notifications
  ├── 1:many → consentLogs
  ├── 1:many → userProgramProgress → recoveryPrograms
  ├── 1:many → forumPosts → forumComments
  └── 1:many → careRecommendations

doctors
  ├── 1:many → doctorDocuments
  ├── 1:many → doctorVerificationLogs
  ├── 1:many → bookings
  └── 1:many → sessionSummaries

bookings
  ├── 1:1 → payments → invoices
  ├── 1:1 → intakeForms
  ├── 1:1 → sessionSummaries
  └── many:1 → coupons

admin (users with role=admin)
  ├── writes → auditLogs
  ├── writes → doctorVerificationLogs
  └── reviews → reports

reports
  └── polymorphic → forumPosts | forumComments | doctors | users
```

---

### 6.2 Storage Strategy

| Data Type | Storage Location | Reason |
|---|---|---|
| All collections above | MongoDB Atlas | Primary operational store |
| Doctor documents (license, degree, ID) | Object storage (S3/R2) | Binary files, signed URLs only |
| Session summary PDFs | Object storage | Generated files |
| Invoice PDFs | Object storage | Generated files |
| User avatars | Object storage | Binary media |
| Doctor profile photos | Object storage | Binary media |
| Recovery program thumbnails | Object storage | Binary media |
| Auth tokens, session state | Redis (later) | Fast TTL-based lookup |
| Rate limiting counters | Redis (later) | High-frequency writes |
| Notification queues | Redis / BullMQ (later) | Async delivery |
| Old chat messages (90d+) | MongoDB cold tier / Atlas archiving | Cost optimization |
| Audit logs (6m+) | MongoDB cold tier | Compliance retention |
| Mood logs (2y+) | Archive or aggregate | Analytics only |

Object storage rule: Never store binary files in MongoDB. Always store the URL reference. All URLs must be signed/private — no public bucket access for sensitive documents.

---

### 6.3 Sensitive Data Handling

| Field / Category | Sensitivity | Treatment |
|---|---|---|
| passwordHash | Critical | Bcrypt (cost 12+). Never logged, never returned in API. |
| twoFactorSecret | Critical | AES-256 encrypted at rest. Never exposed in responses. |
| authTokens.tokenHash | Critical | Store only SHA-256 hash of raw token. Raw token sent once to client only. |
| journalEntries.content | Critical | AES-256 encrypted at rest. User-only access. Never in AI pipelines without consent. |
| chatMessages.content | Critical | AES-256 encrypted at rest. Never in logs. |
| doctorDocuments.fileUrl | Critical | Signed URLs with short TTL (15 min). Private bucket. |
| intakeForms.responses | Critical | PHI. Encrypted at rest. Doctor + user access only. |
| sessionSummaries.doctorNotes | Critical | PHI. Encrypted at rest. Doctor + user access only. |
| directMessages.content | Critical | PHI. Encrypted at rest. Two-party access only. |
| payments.gatewayResponse | High | Encrypted at rest. Never logged. |
| licenseNumber | Critical | AES-256 encrypted. Admin-only access. |
| bankAccountRef | Critical | Store only gateway reference token, never raw account numbers. |
| consentLogs | High | Immutable. Legally significant. Retain minimum 5 years. |
| auditLogs | High | Immutable. Retain minimum 2 years. |
| forumPosts.authorId (anonymous) | High | Never expose when isAnonymous=true. Enforce at query layer, not just UI. |
| reports.reporterId | High | Never expose to reported party. Admin-only. |
| assessments.responses | High | PHI. Encrypted at rest. |
| moodLogs.note | High | PHI. Encrypted at rest. |

General rules:
- Encryption at rest: AES-256 for all PHI fields.
- Encryption in transit: TLS 1.2+ enforced everywhere.
- No PHI in logs, error messages, or analytics events.
- No PHI in URLs or query parameters.
- Soft deletes only for user data — hard delete only on verified GDPR erasure request.

---

---

## PART 7 — INDEXING, HOT/COLD DATA & GROWTH READINESS

---

### 7.1 Indexing Recommendations by Collection

**users**
```
{ email } — unique
{ phone } — sparse unique
{ subscriptionId }
{ isActive, createdAt }
{ deletedAt } — sparse (soft delete queries)
```

**authTokens**
```
{ userId, type, expiresAt } — compound
{ expiresAt } — TTL index (auto-expire)
{ tokenHash } — unique
```

**doctors**
```
{ email } — unique
{ verificationStatus, isVerified }
{ specializations } — multikey
{ languages } — multikey
{ rating, totalReviews }
```

**doctorDocuments**
```
{ doctorId, status }
{ doctorId, documentType }
```

**bookings**
```
{ userId, status }
{ doctorId, scheduledAt }
{ status, scheduledAt } — for admin queries
{ paymentId }
```

**payments**
```
{ userId, status }
{ gatewayTransactionId } — unique
{ bookingId }
{ createdAt } — for financial reporting
```

**chatSessions**
```
{ userId, status }
{ userId, lastMessageAt }
{ crisisDetected } — sparse, for safety monitoring
```

**chatMessages**
```
{ sessionId, createdAt } — compound (primary query pattern)
{ crisisFlag } — sparse
```

**assessments**
```
{ userId, assessmentType, completedAt }
{ userId, severityLevel }
```

**moodLogs**
```
{ userId, loggedAt }
```

**journalEntries**
```
{ userId, createdAt }
{ userId, deletedAt } — sparse
```

**notifications**
```
{ recipientId, isRead, createdAt }
{ createdAt } — TTL index (90-day auto-expire)
```

**consentLogs**
```
{ userId, consentType }
{ createdAt }
```

**auditLogs**
```
{ actorId, action, createdAt }
{ targetType, targetId }
{ createdAt }
```

**forumPosts**
```
{ category, status, createdAt }
{ authorId }
{ status, reportCount } — for moderation queue
```

**forumComments**
```
{ postId, createdAt }
```

**subscriptions**
```
{ userId } — unique
{ status, currentPeriodEnd }
{ gatewaySubscriptionId } — unique sparse
```

**userProgramProgress**
```
{ userId, programId } — compound unique
{ userId, status }
```

**reports**
```
{ status, createdAt }
{ targetType, targetId }
{ reporterId }
```

---

### 7.2 Hot vs Cold Data Strategy

| Collection | Classification | Strategy |
|---|---|---|
| chatMessages | Hot (recent 30d) / Cold (30d+) | Archive to Atlas cold tier after 30 days. Keep sessionId index hot. |
| moodLogs | Hot (recent 90d) / Cold (90d+) | Aggregate older data into monthly summaries. Archive raw logs. |
| auditLogs | Hot (recent 6m) / Cold (6m+) | Move to archive collection. Keep queryable for compliance. |
| notifications | Hot (recent 90d) | TTL index auto-deletes after 90 days. |
| journalEntries | Hot always | User-owned, always accessible. No archiving without user action. |
| assessments | Hot always | Clinical data, always accessible. |
| bookings | Hot (active/recent) / Cold (completed 1y+) | Archive completed bookings older than 1 year. |
| payments | Hot (recent 1y) / Cold (1y+) | Archive for financial compliance. Retain 7 years minimum. |
| forumPosts | Hot always | Community content, always accessible unless removed. |
| doctorDocuments | Cold after approval | Move to cold object storage tier after verification complete. |
| sessionSummaries | Hot always | Clinical records, always accessible. |
| recoveryPrograms | Hot always | Content, always served. |

---

### 7.3 Growth Readiness

**Higher chat volume**
- chatMessages is the highest-growth collection. Design for horizontal sharding by `userId` or `sessionId` when volume exceeds 10M documents.
- Consider moving to a dedicated time-series or append-only store (e.g. Atlas Time Series) for messages at scale.
- Redis caching for active session context (last N messages) reduces DB reads.

**Doctor scaling**
- doctors collection stays small relative to users. No sharding needed early.
- doctorDocuments object storage scales independently.
- Add `availabilitySlots` as a separate collection (`doctorAvailability`) when scheduling complexity grows.

**Bookings scaling**
- Partition bookings by `scheduledAt` date range for time-based queries.
- Add read replicas for booking search and availability queries.
- Consider a separate `bookingSlots` collection for real-time availability management at scale.

**Admin analytics**
- Never run analytics queries on primary operational collections.
- Use MongoDB Atlas Data Federation or a separate analytics replica for admin dashboards.
- Pre-aggregate mood trends, assessment scores, and booking stats into a `analyticsSnapshots` collection (daily cron).

**Future teleconsultation**
- `bookings.roomId` already stores Daily.co room reference.
- Add `sessionRecordingUrl` to sessionSummaries when recording is enabled.
- Add `teleconsultationMetadata` object to bookings for call quality, duration, connection logs.

**Future payment and payout expansion**
- Add `payouts` collection for doctor earnings tracking.
- Add `payoutBatches` for scheduled bulk transfers.
- `payments.gatewayResponse` already stores raw gateway data for reconciliation.
- Add `walletBalance` to doctors for platform wallet model if needed.

---

---

## PART 8 — MVP vs LATER SCHEMA CLASSIFICATION

---

### 8.1 Required Now (MVP)

These collections and their core fields must be implemented before launch:

| Collection | Status |
|---|---|
| users | MVP — full schema |
| authTokens | MVP — full schema |
| doctors | MVP — full schema |
| doctorDocuments | MVP — full schema |
| doctorVerificationLogs | MVP — full schema |
| bookings | MVP — full schema |
| payments | MVP — full schema |
| invoices | MVP — full schema |
| coupons | MVP — full schema |
| intakeForms | MVP — full schema |
| chatSessions | MVP — full schema |
| chatMessages | MVP — full schema |
| assessments | MVP — full schema |
| moodLogs | MVP — full schema |
| journalEntries | MVP — full schema |
| sessionSummaries | MVP — full schema |
| careRecommendations | MVP — full schema |
| notifications | MVP — full schema |
| consentLogs | MVP — full schema |
| auditLogs | MVP — full schema |
| reports | MVP — full schema |
| subscriptions | MVP — full schema |
| recoveryPrograms | MVP — full schema |
| userProgramProgress | MVP — full schema |
| forumPosts | MVP — full schema |
| forumComments | MVP — full schema |

---

### 8.2 Schema Defined Now, Implementation Deferred

These are designed in this blueprint but should not be built until post-MVP:

| Collection | Defer Reason |
|---|---|
| directMessages | Requires booking-scoped messaging UX, encryption pipeline, and real-time infra. Define schema now, build post-MVP. |
| doctorAvailability (separate) | Current `availabilitySlots` embedded in doctors is sufficient for MVP. Extract to own collection when scheduling complexity grows. |
| payouts | Doctor payout system needs payment gateway payout API integration. Post-MVP. |
| payoutBatches | Depends on payouts collection. Post-MVP. |
| analyticsSnapshots | Pre-aggregation cron for admin analytics. Post-MVP optimization. |
| bookingSlots | Real-time slot management at scale. Post-MVP when booking volume demands it. |

---

### 8.3 Future-Ready Fields (In Schema, Not Used Yet)

These fields are defined in MVP collections but will remain unused until the relevant feature is built:

| Collection | Field | Future Use |
|---|---|---|
| users | institutionId | B2B/enterprise accounts |
| users | referralCode | Referral program |
| bookings | recurringBookingId | Repeat session scheduling |
| sessionSummaries | sharedWithUser | Controlled release of clinical notes |
| sessionSummaries | sessionRecordingUrl | Teleconsultation recording |
| bookings | teleconsultationMetadata | Call quality and session telemetry |
| doctors | institutionAffiliation | Hospital/clinic partnerships |
| doctors | payoutSchedule | Automated payout configuration |
| journalEntries | sharedWithDoctorId | Optional therapist sharing |
| subscriptions | institutionId | Seat-based B2B billing |
| recoveryPrograms | (no deferred fields) | — |

---

### 8.4 Summary Table

| Category | MVP | Post-MVP | Future-Ready |
|---|---|---|---|
| User & Auth | users, authTokens | — | institutionId, referralCode |
| Doctors | doctors, doctorDocuments, doctorVerificationLogs | doctorAvailability (separate) | institutionAffiliation |
| Bookings | bookings, intakeForms | bookingSlots, recurringBookingId | teleconsultationMetadata |
| Payments | payments, invoices, coupons | payouts, payoutBatches | — |
| AI Chat | chatSessions, chatMessages | — | — |
| Health Tracking | assessments, moodLogs, journalEntries | — | sharedWithDoctorId |
| Clinical | sessionSummaries, careRecommendations | — | sessionRecordingUrl |
| Notifications | notifications | — | batchId |
| Compliance | consentLogs, auditLogs | analyticsSnapshots | — |
| Community | forumPosts, forumComments, reports | — | — |
| Subscriptions | subscriptions | — | institutionId |
| Programs | recoveryPrograms, userProgramProgress | — | — |
| Messaging | — | directMessages | — |

---

## END OF DATABASE SCHEMA BLUEPRINT

This document is the canonical data foundation for MindGuard AI.
All Mongoose model implementation, API design, and migration planning should reference this blueprint.

Last updated: April 2026
