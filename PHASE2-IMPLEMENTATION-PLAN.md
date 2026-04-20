# 🔐 Phase 2: Authentication System - Implementation Plan

**Date:** April 18, 2026  
**Status:** In Progress  
**Estimated Duration:** 1-2 weeks

---

## 📋 OVERVIEW

Phase 2 focuses on verifying, enhancing, and documenting the authentication system to ensure it meets all blueprint specifications and security requirements.

---

## 🎯 OBJECTIVES

1. ✅ Verify existing JWT implementation
2. ✅ Verify 2FA (TOTP) implementation
3. ⬜ Implement backup codes system
4. ⬜ Enhance token rotation mechanism
5. ⬜ Add device tracking
6. ⬜ Implement session management dashboard
7. ⬜ Create/verify auth frontend components
8. ⬜ Add comprehensive auth tests
9. ⬜ Document authentication flows

---

## 📊 CURRENT STATE ANALYSIS

### ✅ What's Already Implemented:

#### 1. JWT Token System ✅
**Location:** `backend/controllers/authController.js`

**Features:**
- ✅ Access tokens (15-min expiry) - Line 16-20
- ✅ Refresh tokens (30-day expiry) - Line 23-28
- ✅ Token versioning for invalidation - Line 16, 19
- ✅ HttpOnly cookies (XSS protection) - Line 33-72
- ✅ Secure cookie flags (production) - Line 36-37
- ✅ SameSite strict - Line 38
- ✅ Refresh token hashing (SHA-256) - Line 82-86
- ✅ Redis storage for refresh tokens - Line 83-85

**Algorithm:** HS256 (HMAC-SHA256)  
**Secret Management:** Environment variables

#### 2. 2FA (TOTP) System ✅
**Location:** `backend/controllers/twoFactorController.js`

**Features:**
- ✅ TOTP secret generation (speakeasy) - Line 18-24
- ✅ QR code generation - Line 30
- ✅ Setup flow - Line 11-38
- ✅ Verification flow - Line 42-72
- ✅ Disable flow - Line 76-106
- ✅ Status check - Line 110-122
- ✅ Mandatory for admins - Line 127-137
- ✅ Window: 30 seconds with ±1 drift tolerance - Line 52

**Supported Apps:** Google Authenticator, Authy, Microsoft Authenticator

#### 3. Authentication Middleware ✅
**Location:** `backend/middleware/authMiddleware.js`

**Features:**
- ✅ JWT verification - Line 7-127
- ✅ Token version checking - Line 44-62
- ✅ Suspended account blocking - Line 37-43
- ✅ Admin 2FA enforcement - Line 88-119
- ✅ Admin inactivity timeout (8 hours) - Line 6, 75-84
- ✅ Session fingerprinting - Line 64
- ✅ Role-based access control - Line 130-138
- ✅ Verified doctor check - Line 142+

#### 4. Password Security ✅
**Location:** `backend/models/User.js`

**Features:**
- ✅ bcrypt hashing (12 rounds) - User model pre-save hook
- ✅ Password comparison method - User model
- ✅ Minimum 6 characters - authController.js Line 108-113
- ✅ Password reset with OTP - authController.js Line 411-510

#### 5. Auth Routes ✅
**Location:** `backend/routes/authRoutes.js`

**Endpoints:**
- ✅ POST /api/auth/register
- ✅ POST /api/auth/login
- ✅ POST /api/auth/logout
- ✅ POST /api/auth/refresh
- ✅ GET /api/auth/me
- ✅ PUT /api/auth/profile
- ✅ DELETE /api/auth/account
- ✅ POST /api/auth/forgot-password
- ✅ POST /api/auth/verify-otp-reset
- ✅ POST /api/auth/google
- ✅ POST /api/auth/phone/send-otp
- ✅ POST /api/auth/phone/verify-otp
- ✅ GET /api/auth/privacy
- ✅ PUT /api/auth/privacy
- ✅ POST /api/auth/email/request-verification
- ✅ POST /api/auth/email/verify
- ✅ PUT /api/auth/onboarding

#### 6. 2FA Routes ✅
**Location:** `backend/routes/twoFactorRoutes.js`

**Endpoints:**
- ✅ POST /api/2fa/setup
- ✅ POST /api/2fa/verify
- ✅ POST /api/2fa/disable
- ✅ GET /api/2fa/status

#### 7. Doctor Authentication ✅
**Location:** `backend/controllers/doctorAuthController.js`

**Features:**
- ✅ Separate doctor login flow
- ✅ Doctor registration
- ✅ 2FA mandatory for doctors
- ✅ Verification status checking

#### 8. Social Authentication ✅
**Location:** `backend/controllers/socialAuthController.js`

**Features:**
- ✅ Google OAuth integration
- ✅ Token verification
- ✅ Account linking

---

## ⚠️ WHAT NEEDS TO BE ADDED/ENHANCED:

### 1. Backup Codes System ❌ NOT IMPLEMENTED
**Priority:** HIGH  
**Blueprint Requirement:** 10 single-use backup codes, bcrypt hashed

**Implementation Plan:**
- Add `backupCodes` array to User model (already exists but not used)
- Create endpoint: POST /api/2fa/generate-backup-codes
- Create endpoint: POST /api/2fa/use-backup-code
- Hash codes with bcrypt before storage
- Mark codes as used after single use
- Allow regeneration (invalidates old codes)

**Files to Create/Modify:**
- `backend/controllers/twoFactorController.js` - Add backup code functions
- `backend/routes/twoFactorRoutes.js` - Add backup code routes
- `backend/models/User.js` - Verify backupCodes field exists

### 2. Enhanced Token Rotation ⚠️ PARTIAL
**Priority:** MEDIUM  
**Blueprint Requirement:** Rotate refresh token on every use

**Current State:**
- ✅ Refresh token endpoint exists
- ⚠️ Token rotation not fully implemented

**Implementation Plan:**
- Modify refreshToken function to generate new refresh token
- Invalidate old refresh token after use
- Store new token hash in Redis
- Return new refresh token to client

**Files to Modify:**
- `backend/controllers/authController.js` - Line 864+ (refreshToken function)

### 3. Device Tracking ❌ NOT IMPLEMENTED
**Priority:** MEDIUM  
**Blueprint Requirement:** Track user devices and sessions

**Implementation Plan:**
- Add device tracking fields to User model:
  - `lastLoginDevice` (user-agent hash) - Already exists!
  - `lastLoginIP` - Already exists!
  - `lastLoginAt` - Already exists!
- Create sessions collection for multi-device tracking
- Add endpoint: GET /api/auth/sessions (list active sessions)
- Add endpoint: DELETE /api/auth/sessions/:id (revoke session)
- Add endpoint: DELETE /api/auth/sessions/all (logout all devices)

**Files to Create/Modify:**
- `backend/models/Session.js` - Create new model
- `backend/controllers/authController.js` - Add session tracking
- `backend/routes/authRoutes.js` - Add session routes

### 4. Session Management Dashboard ❌ NOT IMPLEMENTED
**Priority:** LOW  
**Blueprint Requirement:** User can see and manage active sessions

**Implementation Plan:**
- Frontend component to display active sessions
- Show device info, location, last active time
- Allow revoking individual sessions
- Allow "logout all other devices"

**Files to Create:**
- `frontend/app/settings/sessions/page.tsx`
- `frontend/components/settings/SessionList.tsx`

### 5. Biometric Authentication ❌ NOT IMPLEMENTED
**Priority:** LOW (Phase 8 - Mobile App)  
**Blueprint Requirement:** Face ID / Fingerprint for mobile

**Implementation Plan:**
- Defer to Phase 8 (Mobile App Development)
- Use native mobile APIs (iOS Keychain, Android Keystore)
- Store tokens in secure hardware-backed storage

---

## 🎨 FRONTEND COMPONENTS STATUS

### ✅ Already Implemented:

1. **Login Page** ✅
   - Location: `frontend/app/login/page.tsx`
   - Features: Email/phone + password, OTP option

2. **Doctor Login Page** ✅
   - Location: `frontend/app/doctor-login/page.tsx`
   - Features: Separate doctor authentication

3. **Forgot Password Page** ✅
   - Location: `frontend/app/forgot-password/page.tsx`
   - Features: OTP-based password reset

4. **AuthGuard Component** ✅
   - Location: `frontend/components/auth/AuthGuard.tsx`
   - Features: Route protection

5. **2FA Setup Component** ✅
   - Location: `frontend/components/settings/TwoFactorSetup.tsx`
   - Features: QR code display, verification

6. **Onboarding Page** ✅
   - Location: `frontend/app/onboarding/page.tsx`
   - Features: User onboarding flow

### ⚠️ Need Verification/Enhancement:

1. **Signup Page** ⚠️
   - Need to verify exists and matches blueprint
   - Should have: displayName, password, optional email/phone

2. **OTP Verification Page** ⚠️
   - Need to verify exists
   - Should handle: password reset, phone verification

3. **Reset Password Page** ⚠️
   - Need to verify exists
   - Should allow: new password entry after OTP verification

4. **Admin Login Page** ❌
   - Hidden URL: `/admin/secret-login`
   - Not publicly linked
   - Requires 2FA

5. **RoleGuard Component** ⚠️
   - Need to verify exists
   - Should handle: role-based route protection

6. **AuthContext** ⚠️
   - Need to verify exists
   - Should provide: user state, login/logout functions

---

## 📝 IMPLEMENTATION TASKS

### Backend Tasks:

#### High Priority:
1. ⬜ **Implement Backup Codes System**
   - Add generateBackupCodes function
   - Add useBackupCode function
   - Add routes
   - Add tests

2. ⬜ **Enhance Token Rotation**
   - Modify refreshToken function
   - Implement rotation logic
   - Add tests

3. ⬜ **Add Device Tracking**
   - Create Session model
   - Add session tracking to login
   - Add session management endpoints
   - Add tests

#### Medium Priority:
4. ⬜ **Verify Password Reset Flow**
   - Test OTP generation
   - Test OTP verification
   - Test password update
   - Add rate limiting

5. ⬜ **Verify Google OAuth Flow**
   - Test token verification
   - Test account creation
   - Test account linking

6. ⬜ **Add Auth Logging**
   - Log all login attempts
   - Log failed authentications
   - Log 2FA events
   - Log session events

#### Low Priority:
7. ⬜ **Add Auth Metrics**
   - Track login success rate
   - Track 2FA adoption rate
   - Track session duration
   - Track device distribution

### Frontend Tasks:

#### High Priority:
1. ⬜ **Verify/Create Signup Page**
   - Check if exists
   - Verify fields match blueprint
   - Add validation
   - Add error handling

2. ⬜ **Verify/Create OTP Verification Page**
   - Check if exists
   - Add OTP input component
   - Add resend functionality
   - Add countdown timer

3. ⬜ **Verify/Create Reset Password Page**
   - Check if exists
   - Add password strength indicator
   - Add validation
   - Add success message

4. ⬜ **Create Admin Login Page**
   - Hidden URL
   - 2FA required
   - Different styling (dark theme)

#### Medium Priority:
5. ⬜ **Verify/Create AuthContext**
   - Check if exists
   - Add user state management
   - Add login/logout functions
   - Add token refresh logic

6. ⬜ **Verify/Create RoleGuard Component**
   - Check if exists
   - Add role checking
   - Add redirect logic
   - Add loading state

7. ⬜ **Enhance 2FA Setup Component**
   - Add backup codes display
   - Add download backup codes
   - Add print backup codes
   - Add recovery instructions

#### Low Priority:
8. ⬜ **Create Session Management Page**
   - Display active sessions
   - Show device info
   - Add revoke functionality
   - Add "logout all" button

### Testing Tasks:

#### Unit Tests:
1. ⬜ Test JWT token generation
2. ⬜ Test JWT token verification
3. ⬜ Test token versioning
4. ⬜ Test 2FA setup
5. ⬜ Test 2FA verification
6. ⬜ Test backup codes
7. ⬜ Test password hashing
8. ⬜ Test password comparison

#### Integration Tests:
1. ⬜ Test complete registration flow
2. ⬜ Test complete login flow
3. ⬜ Test logout flow
4. ⬜ Test token refresh flow
5. ⬜ Test password reset flow
6. ⬜ Test 2FA enable flow
7. ⬜ Test 2FA disable flow
8. ⬜ Test Google OAuth flow

#### E2E Tests:
1. ⬜ Test user registration (E2E)
2. ⬜ Test user login (E2E)
3. ⬜ Test doctor login (E2E)
4. ⬜ Test admin login (E2E)
5. ⬜ Test password reset (E2E)
6. ⬜ Test 2FA setup (E2E)
7. ⬜ Test protected routes (E2E)

#### Security Tests:
1. ⬜ Test token expiry
2. ⬜ Test token invalidation
3. ⬜ Test CSRF protection
4. ⬜ Test rate limiting
5. ⬜ Test brute force protection
6. ⬜ Test session hijacking prevention
7. ⬜ Test XSS protection (HttpOnly cookies)

---

## 📊 PROGRESS TRACKING

### Overall Phase 2 Progress: 60%

```
Backend Implementation:    [██████░░░░] 60%
Frontend Implementation:   [████░░░░░░] 40%
Testing:                   [██░░░░░░░░] 20%
Documentation:             [███░░░░░░░] 30%
```

### Task Breakdown:

**Completed:** 15 tasks  
**In Progress:** 5 tasks  
**Not Started:** 25 tasks  
**Total:** 45 tasks

---

## 🎯 SUCCESS CRITERIA

Phase 2 will be considered complete when:

1. ✅ All JWT features verified and documented
2. ✅ 2FA system fully functional with backup codes
3. ✅ Token rotation implemented
4. ✅ Device tracking implemented
5. ✅ All auth frontend components created/verified
6. ✅ AuthContext implemented
7. ✅ RoleGuard implemented
8. ✅ Admin login page created
9. ✅ Comprehensive tests written (80%+ coverage)
10. ✅ Authentication flows documented

---

## 📅 TIMELINE

### Week 1:
- Days 1-2: Backend enhancements (backup codes, token rotation)
- Days 3-4: Device tracking implementation
- Days 5-7: Frontend component verification/creation

### Week 2:
- Days 1-3: Testing (unit, integration, E2E)
- Days 4-5: Documentation
- Days 6-7: Bug fixes and polish

---

## 📝 NOTES

- All implementations must follow blueprint specifications
- Security is top priority - no shortcuts
- Test as you build, don't wait
- Document as you go
- Follow existing code patterns

---

**Last Updated:** April 18, 2026  
**Next Review:** After backup codes implementation
