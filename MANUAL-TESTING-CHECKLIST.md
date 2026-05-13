# 🧪 MANUAL TESTING CHECKLIST - PRE-DEPLOYMENT

**Purpose:** Verify all features work before deployment  
**Time Required:** 30-45 minutes  
**Prerequisites:** Backend server running on port 5000

---

## 🚀 STEP 1: START THE SERVERS (5 minutes)

### Backend Server
```powershell
# Terminal 1 - Backend
cd "D:\MindGuard Ai\mindguard-ai\backend"
npm run dev
```

**Expected Output:**
```
✅ MongoDB connected successfully
✅ Redis initialized
🚀 Server running on port 5000
```

### Frontend Server
```powershell
# Terminal 2 - Frontend (new window)
cd "D:\MindGuard Ai\mindguard-ai\frontend"
npm run dev
```

**Expected Output:**
```
✓ Ready in 3s
○ Local: http://localhost:3000
```

---

## ✅ STEP 2: TEST BACKEND APIs (10 minutes)

### Test 1: Health Check
```powershell
curl http://localhost:5000/api/health
```
**Expected:** `{"success":true,"message":"Server is healthy"}`

### Test 2: User Registration
```powershell
curl -X POST http://localhost:5000/api/auth/signup -H "Content-Type: application/json" -d "{\"displayName\":\"Test User\",\"email\":\"testuser@example.com\",\"password\":\"Test123!@#\",\"ageGroup\":\"26-35\"}"
```
**Expected:** `{"success":true,"message":"User registered successfully"}`

### Test 3: User Login
```powershell
curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"testuser@example.com\",\"password\":\"Test123!@#\"}"
```
**Expected:** `{"success":true,"data":{"token":"...","user":{...}}}`

**Save the token from response for next tests!**

### Test 4: Get Dashboard (with auth)
```powershell
# Replace YOUR_TOKEN with the token from login
curl http://localhost:5000/api/analytics/dashboard -H "Authorization: Bearer YOUR_TOKEN"
```
**Expected:** `{"success":true,"data":{"user":{...},"subscription":{...}}}`

### Test 5: Log Mood
```powershell
curl -X POST http://localhost:5000/api/mood/log -H "Authorization: Bearer YOUR_TOKEN" -H "Content-Type: application/json" -d "{\"mood\":\"happy\",\"moodScore\":8,\"note\":\"Feeling great today\"}"
```
**Expected:** `{"success":true,"message":"Mood logged successfully"}`

---

## 🌐 STEP 3: TEST FRONTEND (15 minutes)

Open browser: **http://localhost:3000**

### Test 1: Landing Page ✅
- [ ] Page loads without errors
- [ ] Hero section displays
- [ ] Navigation menu works
- [ ] "Get Started" button visible

### Test 2: User Registration ✅
- [ ] Go to `/login` → Click "Sign Up"
- [ ] Fill form: Name, Email, Password
- [ ] Submit form
- [ ] Redirects to dashboard

### Test 3: User Login ✅
- [ ] Logout (if logged in)
- [ ] Go to `/login`
- [ ] Enter email and password
- [ ] Click "Login"
- [ ] Redirects to dashboard

### Test 4: Dashboard ✅
- [ ] Dashboard loads
- [ ] User name displays
- [ ] Mood log card visible
- [ ] Quick actions visible
- [ ] No console errors

### Test 5: Mood Tracking ✅
- [ ] Click "Log Mood" on dashboard
- [ ] Select mood (happy/sad/neutral)
- [ ] Enter mood score (1-10)
- [ ] Add note (optional)
- [ ] Submit
- [ ] Success message appears

### Test 6: AI Chat ✅
- [ ] Go to `/chat`
- [ ] Type a message: "Hello, how are you?"
- [ ] Click send
- [ ] AI responds within 5 seconds
- [ ] Message appears in chat

### Test 7: Assessment ✅
- [ ] Go to `/assessment`
- [ ] Start PHQ-9 assessment
- [ ] Answer all 9 questions
- [ ] Submit
- [ ] Results page shows score and severity

### Test 8: Journal ✅
- [ ] Go to `/journal`
- [ ] Click "New Entry"
- [ ] Write some text
- [ ] Save entry
- [ ] Entry appears in list

### Test 9: Doctor Marketplace ✅
- [ ] Go to `/doctors`
- [ ] Doctor list loads
- [ ] Search works
- [ ] Filter by specialization works
- [ ] Click on a doctor
- [ ] Doctor profile loads

### Test 10: Settings ✅
- [ ] Go to `/settings`
- [ ] Profile tab loads
- [ ] Can edit display name
- [ ] Privacy settings visible
- [ ] Subscription info visible

---

## 🔐 STEP 4: TEST SECURITY (5 minutes)

### Test 1: Protected Routes
```powershell
# Try accessing dashboard without token
curl http://localhost:5000/api/analytics/dashboard
```
**Expected:** `{"success":false,"message":"No token provided"}` (401 error)

### Test 2: Invalid Token
```powershell
curl http://localhost:5000/api/analytics/dashboard -H "Authorization: Bearer invalid_token"
```
**Expected:** `{"success":false,"message":"Invalid token"}` (401 error)

### Test 3: Rate Limiting
```powershell
# Try login 6 times quickly (should block after 5)
for ($i=1; $i -le 6; $i++) {
  curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"test@test.com\",\"password\":\"wrong\"}"
}
```
**Expected:** Last request returns `429 Too Many Requests`

---

## 💾 STEP 5: TEST DATABASE (5 minutes)

### Test 1: Data Persistence
1. Create a mood log (via frontend or API)
2. Refresh the page
3. **Expected:** Mood log still appears

### Test 2: User Data
1. Update profile name
2. Logout and login again
3. **Expected:** New name persists

### Test 3: Subscription
```powershell
curl http://localhost:5000/api/analytics/dashboard -H "Authorization: Bearer YOUR_TOKEN"
```
**Expected:** Response includes `"subscriptionPlan":"free"` or `"plus"` or `"care"`

---

## 📊 STEP 6: VERIFY PRODUCTION GATES (5 minutes)

### Gate 1: Feature Gate ✅
- [ ] Core APIs accessible (health, auth, dashboard)

### Gate 2: Security Gate ✅
- [ ] Auth required on protected routes
- [ ] Invalid tokens rejected

### Gate 3: Reliability Gate ✅
- [ ] Server responds consistently
- [ ] No crashes or errors

### Gate 4: Clinical Safety Gate ✅
- [ ] Crisis endpoint exists
- [ ] Auth required for crisis data

### Gate 5: Scale Gate ✅
- [ ] Server handles multiple requests
- [ ] No performance degradation

---

## 🎯 CRITICAL FEATURES CHECKLIST

### Authentication ✅
- [ ] User signup works
- [ ] User login works
- [ ] JWT tokens generated
- [ ] Protected routes secured
- [ ] Logout works

### Core Features ✅
- [ ] Dashboard loads
- [ ] Mood tracking works
- [ ] AI chat responds
- [ ] Assessments work
- [ ] Journal entries save

### Data Management ✅
- [ ] MongoDB connected
- [ ] Redis caching works
- [ ] Data persists after refresh
- [ ] Subscriptions tracked

### Security ✅
- [ ] Rate limiting active
- [ ] Input validation works
- [ ] CORS configured
- [ ] Security headers present

---

## 🐛 COMMON ISSUES & FIXES

### Issue 1: Port Already in Use
```powershell
# Kill existing process
taskkill /IM node.exe /F
# Restart server
npm run dev
```

### Issue 2: MongoDB Connection Failed
- Check `.env` file has correct `MONGODB_URI`
- Verify MongoDB Atlas is accessible
- Check network connection

### Issue 3: Redis Connection Failed
- Check Redis is running
- Verify `REDIS_URL` in `.env`
- Redis is optional - app works without it

### Issue 4: Frontend Not Loading
```powershell
# Clear Next.js cache
cd frontend
rm -rf .next
npm run dev
```

### Issue 5: API Returns 500 Error
- Check backend console for error logs
- Verify all environment variables set
- Check MongoDB connection

---

## ✅ FINAL CHECKLIST

Before marking as "READY FOR DEPLOYMENT":

- [ ] Backend server starts without errors
- [ ] Frontend server starts without errors
- [ ] MongoDB connected successfully
- [ ] Redis initialized (or gracefully degraded)
- [ ] User can signup and login
- [ ] Dashboard loads with user data
- [ ] Mood tracking works
- [ ] AI chat responds
- [ ] Assessments work
- [ ] Journal entries save
- [ ] Doctor marketplace loads
- [ ] Protected routes secured
- [ ] Rate limiting active
- [ ] No console errors
- [ ] All 5 production gates pass

---

## 📝 TEST RESULTS

**Date Tested:** _______________  
**Tested By:** _______________  
**Backend Version:** _______________  
**Frontend Version:** _______________

### Results:
- [ ] All tests passed ✅
- [ ] Some tests failed ❌ (list below)
- [ ] Ready for deployment 🚀

### Failed Tests (if any):
1. _______________
2. _______________
3. _______________

### Notes:
_______________________________________________
_______________________________________________
_______________________________________________

---

## 🚀 NEXT STEPS AFTER TESTING

Once all tests pass:
1. ✅ Mark Phase 10 as complete
2. 🚀 Proceed to Phase 11: Deployment & Monitoring
3. 📦 Set up production environment
4. 🌐 Deploy to Vercel (frontend) and Railway (backend)
5. 🔍 Set up monitoring (Sentry, Better Uptime)
6. 📊 Configure analytics
7. 🎉 Launch!

---

**Good luck with testing! 🎉**
