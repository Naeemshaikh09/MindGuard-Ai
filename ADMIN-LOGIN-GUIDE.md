# Admin Login Testing Guide

## Quick Start

### Step 1: Create Admin User

Run the admin creation script:

```bash
cd mindguard-ai
node backend/scripts/createAdmin.js
```

**Default Credentials:**
- Display Name: `admin`
- Email: `admin@mindguard.ai`
- Password: `Admin@123`
- Role: `super_admin`

**Custom Credentials:**
```bash
ADMIN_USERNAME=myadmin ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=MySecurePass123 node backend/scripts/createAdmin.js
```

### Step 2: Start Backend Server

```bash
cd backend
npm run dev
```

Server should start on: `http://localhost:5000`

### Step 3: Start Frontend Server

```bash
cd frontend
npm run dev
```

Frontend should start on: `http://localhost:3001`

### Step 4: Login

1. Navigate to: `http://localhost:3001/login`
2. Enter credentials:
   - Display Name: `admin`
   - Password: `Admin@123`
3. Click "Login"

### Step 5: Access Admin Panel

Navigate to: `http://localhost:3001/admin`

You should see the admin dashboard with:
- **Overview Stats** (21 metrics)
- **Recent Activity**
- **User Management**
- **Doctor Verification Queue**
- **Crisis Alerts**

---

## Admin Features to Test

### 1. Dashboard Overview

**Endpoint:** `GET /api/admin/stats`

**Metrics Displayed:**
- Total Users, Active Today, Active This Week
- High Risk Users, Crisis Messages
- Total Chats, Journals, Mood Logs
- Total Bookings, Completed Sessions
- Total Doctors, Verified Doctors, Pending Doctors
- New Signups Today, Rejected Doctors
- Cancelled Bookings, No-Shows
- Reports Generated, Crisis Flags (Last 7 Days)
- Total Revenue, Platform Revenue (Current Month)

**Additional Data:**
- Risk Distribution Chart
- Weekly Signups Chart
- Recent Forum Posts
- Login Methods Breakdown

### 2. User Management

**Search Users:**
```bash
curl http://localhost:5000/api/admin/users?page=1 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Search by Email:**
```bash
curl "http://localhost:5000/api/admin/users?email=user@example.com" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Get User Profile:**
```bash
curl http://localhost:5000/api/admin/users/USER_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Suspend User:**
```bash
curl -X POST http://localhost:5000/api/admin/users/USER_ID/suspend \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Violation of terms of service"}'
```

**Add Admin Note:**
```bash
curl -X POST http://localhost:5000/api/admin/users/USER_ID/notes \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"noteContent": "User contacted support regarding billing issue"}'
```

### 3. Doctor Verification

**Get Verification Queue:**
```bash
curl http://localhost:5000/api/admin/doctors/verification-queue \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Get Doctor Details:**
```bash
curl http://localhost:5000/api/admin/doctors/DOCTOR_ID/verification \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Approve Layer 1 (Identity):**
```bash
curl -X POST http://localhost:5000/api/admin/doctors/DOCTOR_ID/approve-layer1 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notes": "Identity documents verified"}'
```

**Approve Layer 2 (Credentials):**
```bash
curl -X POST http://localhost:5000/api/admin/doctors/DOCTOR_ID/approve-layer2 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notes": "Degree and registration verified"}'
```

**Full Approval (Layer 3):**
```bash
curl -X POST http://localhost:5000/api/admin/doctors/DOCTOR_ID/approve \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notes": "All verification complete. Doctor approved."}'
```

**Reject Doctor:**
```bash
curl -X POST http://localhost:5000/api/admin/doctors/DOCTOR_ID/reject \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Invalid registration number"}'
```

**Request Correction:**
```bash
curl -X POST http://localhost:5000/api/admin/doctors/DOCTOR_ID/request-correction \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"correctionRequest": "Please upload a clearer photo of your degree certificate"}'
```

**View Document (Signed URL):**
```bash
curl http://localhost:5000/api/admin/doctors/DOCTOR_ID/documents/degreeCertificate/signed-url \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 4. Crisis Alerts

**Get Crisis Alerts:**
```bash
curl http://localhost:5000/api/admin/crisis-alerts \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 5. Forum Moderation

**Delete Forum Post:**
```bash
curl -X DELETE http://localhost:5000/api/admin/forum/POST_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## Admin Roles & Permissions

### Super Admin (`super_admin`)
- Full system access
- Can manage all users, doctors, bookings
- Can update feature flags
- Can access all admin endpoints

### Verification Admin (`verification_admin`)
- Doctor verification only
- Can approve/reject doctors
- Can view doctor documents
- Cannot manage users or bookings

### Support Admin (`support_admin`)
- User support and notes
- Can view user profiles
- Can add admin notes
- Can reset passwords
- Cannot suspend users or manage doctors

### Moderation Admin (`moderation_admin`)
- Forum moderation
- Can delete forum posts
- Can view crisis alerts
- Cannot manage users or doctors

### Finance Admin (`finance_admin`)
- Payments and payouts
- Can process payouts
- Can view revenue stats
- Cannot manage users or doctors

### Developer Ops (`developer_ops`)
- System operations
- Can view system health
- Can access audit logs
- Cannot manage users or doctors

---

## Security Features

### 2FA Enforcement
- All admin accounts MUST have 2FA enabled (except for initial testing)
- Admin script creates user with 2FA disabled for testing
- Enable 2FA in Settings after first login

### Audit Logging
- All admin actions are automatically logged
- Logs include: adminId, action, resource, timestamp, IP address, user agent
- Logs are append-only (cannot be modified or deleted)
- Auto-deleted after 90 days (DPDP Act 2023 compliance)

### Session Management
- Admin sessions expire after 8 hours of inactivity
- Suspending a user increments tokenVersion (invalidates all sessions)
- JWT tokens include tokenVersion for validation

### PII Protection
- Email masked: "john.doe@gmail.com" → "jo***@gmail.com"
- Phone masked: "+919876543210" → "+91-XXXXX-3210"
- Bank account masked: "123456789012" → "********9012"
- Mental health data never exposed in admin endpoints

---

## Troubleshooting

### Issue: "Admin access required"
**Solution:** Ensure your user has an admin role:
```javascript
db.users.updateOne(
  { displayName: "yourusername" },
  { $set: { role: "super_admin" } }
);
```

### Issue: "2FA is mandatory for admin accounts"
**Solution:** Temporarily disable 2FA for testing:
```javascript
db.users.updateOne(
  { displayName: "admin" },
  { $set: { twoFactorEnabled: false } }
);
```

### Issue: "Invalid token"
**Solution:** 
1. Clear browser cookies
2. Login again to get a new JWT token
3. Check that JWT_SECRET is set in `.env`

### Issue: "Cannot connect to MongoDB"
**Solution:**
1. Ensure MongoDB is running: `mongod`
2. Check MONGODB_URI in `.env`
3. Test connection: `mongosh "mongodb://localhost:27017/mindguard"`

### Issue: Admin panel shows no data
**Solution:**
1. Seed test data: `node backend/utils/seedDoctors.js`
2. Create test users via registration
3. Check backend logs for errors

---

## Next Steps

### Option 1: Continue Testing
- Test all admin endpoints
- Create test doctors and verify them
- Test user management features
- Test crisis alert system

### Option 2: Enable 2FA (Recommended)
1. Login to admin account
2. Go to Settings → Security
3. Enable Two-Factor Authentication
4. Scan QR code with authenticator app
5. Verify with 6-digit code

### Option 3: Continue Development
According to the Master Execution Roadmap:

**Phase 3 — Frontend Redesign (Weeks 5-7)**
- Design system tokens
- Shared components (TrustBar, Stepper, CrisisBanner)
- Landing page redesign
- Login/Onboarding redesign
- Dashboard redesign
- AI Chat SSE streaming
- Doctor listing/profile redesign
- Booking flow redesign

---

## Summary

✅ **Phase 1 Sprint 1** — Security Hardening (COMPLETE)  
✅ **Phase 1 Sprint 2** — Payment & Bank Security (COMPLETE)  
✅ **Phase 2 Sprint 3** — Doctor Trust & Verification Pipeline (COMPLETE)  
✅ **Phase 2 Sprint 4** — Admin Console Backend (COMPLETE)

**You are now ready to:**
1. Test admin functionality
2. Move to Phase 3 (Frontend Redesign)
3. Run test suites to validate everything

**Current Status:** All backend infrastructure complete. Ready for frontend redesign or production deployment.
