# 🔐 OAuth Implementation Guide - Pre-Production Checklist

> **When to use this:** Right before deploying to production, after all core features are tested and working.

---

## 📋 Current Status

### ✅ What You Already Have:
- Google OAuth backend endpoint (`/api/auth/google`)
- JWT + Refresh token system
- User model with social auth support
- Security middleware (WAF, rate limiting, CSRF)
- Test page at `/test-oauth`

### 🎯 What Needs to Be Done:

---

## 🚀 Phase 1: Google OAuth Setup (Priority 1)

### **Step 1: Google Cloud Console Setup**

#### A. Create Project
1. Go to: https://console.cloud.google.com/
2. Click **"Select a project"** → **"New Project"**
3. Name: **MindGuard AI**
4. Click **"Create"**

#### B. Configure OAuth Consent Screen
1. Go to: **APIs & Services → OAuth consent screen**
2. Select: **External** → **Create**
3. Fill in:
   ```
   App name: MindGuard AI
   User support email: your@email.com
   App logo: (upload your logo)
   
   App domain:
   - Homepage: https://yourdomain.com
   - Privacy policy: https://yourdomain.com/privacy
   - Terms of service: https://yourdomain.com/terms
   
   Authorized domains: yourdomain.com
   
   Developer contact: your@email.com
   ```
4. **Scopes**: Add these 3:
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `openid`
5. Click through to **"Back to Dashboard"**

#### C. Create OAuth Credentials
1. Go to: **Credentials**
2. Click: **"+ Create Credentials"** → **"OAuth client ID"**
3. Application type: **Web application**
4. Name: **MindGuard Production**
5. **Authorized JavaScript origins**:
   ```
   https://yourdomain.com
   https://www.yourdomain.com
   ```
6. **Authorized redirect URIs**:
   ```
   https://yourdomain.com
   https://yourdomain.com/auth/callback
   https://www.yourdomain.com
   https://www.yourdomain.com/auth/callback
   ```
7. Click **"Create"**
8. **Copy Client ID**: `123456789-abc.apps.googleusercontent.com`

### **Step 2: Update Environment Variables**

#### Backend `.env` (Production):
```env
GOOGLE_CLIENT_ID=your_production_client_id.apps.googleusercontent.com
FRONTEND_URL=https://yourdomain.com
NODE_ENV=production
```

#### Frontend `.env.production`:
```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_production_client_id.apps.googleusercontent.com
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api
```

### **Step 3: Test in Production**
1. Deploy to production
2. Go to: `https://yourdomain.com/test-oauth`
3. Click "Sign in with Google"
4. Verify successful login
5. Check database for new user record

---

## 🎯 Phase 2: Facebook OAuth (Optional - High Priority for India)

### **Step 1: Facebook Developer Setup**

#### A. Create App
1. Go to: https://developers.facebook.com/
2. Click **"My Apps"** → **"Create App"**
3. Select: **Consumer** → **Next**
4. App name: **MindGuard AI**
5. Contact email: `your@email.com`
6. Click **"Create App"**

#### B. Configure Facebook Login
1. In dashboard, click **"Add Product"**
2. Find **"Facebook Login"** → Click **"Set Up"**
3. Select: **Web**
4. Site URL: `https://yourdomain.com`
5. Click **"Save"** → **"Continue"**

#### C. Get App Credentials
1. Go to: **Settings → Basic**
2. Copy:
   - **App ID**: `1234567890123456`
   - **App Secret**: `abc123def456...`
3. Add **App Domains**: `yourdomain.com`
4. Click **"Save Changes"**

#### D. Configure OAuth Redirect
1. Go to: **Facebook Login → Settings**
2. **Valid OAuth Redirect URIs**:
   ```
   https://yourdomain.com/auth/facebook/callback
   ```
3. Click **"Save Changes"**

#### E. Make App Live
1. Go to: **Settings → Basic**
2. Toggle **"App Mode"** from **Development** to **Live**
3. Confirm

### **Step 2: Update Environment Variables**

```env
# Backend .env
FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret

# Frontend .env.production
NEXT_PUBLIC_FACEBOOK_APP_ID=your_facebook_app_id
```

### **Step 3: Add Routes**

Create: `backend/routes/socialAuthRoutes.js`
```javascript
const express = require('express');
const router = express.Router();
const { facebookAuth, githubAuth, linkedinAuth } = require('../controllers/socialAuthController');

router.post('/facebook', facebookAuth);
router.post('/github', githubAuth);
router.post('/linkedin', linkedinAuth);

module.exports = router;
```

Add to `server.js`:
```javascript
app.use('/api/auth', require('./routes/socialAuthRoutes'));
```

---

## 🎯 Phase 3: GitHub OAuth (Optional - For Developers)

### **Step 1: GitHub Setup**

1. Go to: https://github.com/settings/developers
2. Click: **"New OAuth App"**
3. Fill in:
   ```
   Application name: MindGuard AI
   Homepage URL: https://yourdomain.com
   Authorization callback URL: https://yourdomain.com/auth/github/callback
   ```
4. Click **"Register application"**
5. Copy:
   - **Client ID**: `abc123def456`
   - **Client Secret**: Click **"Generate a new client secret"** → Copy

### **Step 2: Update Environment Variables**

```env
# Backend .env
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret

# Frontend .env.production
NEXT_PUBLIC_GITHUB_CLIENT_ID=your_github_client_id
```

---

## 🎯 Phase 4: LinkedIn OAuth (Optional - For Professionals)

### **Step 1: LinkedIn Setup**

1. Go to: https://www.linkedin.com/developers/apps
2. Click: **"Create app"**
3. Fill in:
   ```
   App name: MindGuard AI
   LinkedIn Page: (create a company page first)
   Privacy policy URL: https://yourdomain.com/privacy
   App logo: (upload)
   ```
4. Click **"Create app"**
5. Go to: **Auth** tab
6. Copy:
   - **Client ID**: `abc123`
   - **Client Secret**: `def456`
7. **Redirect URLs**: Add `https://yourdomain.com/auth/linkedin/callback`
8. **Products**: Request **"Sign In with LinkedIn using OpenID Connect"**

### **Step 2: Update Environment Variables**

```env
# Backend .env
LINKEDIN_CLIENT_ID=your_linkedin_client_id
LINKEDIN_CLIENT_SECRET=your_linkedin_client_secret
LINKEDIN_REDIRECT_URI=https://yourdomain.com/auth/linkedin/callback

# Frontend .env.production
NEXT_PUBLIC_LINKEDIN_CLIENT_ID=your_linkedin_client_id
```

---

## ✅ Pre-Production Checklist

### **Security:**
- [ ] All OAuth credentials stored in environment variables (not hardcoded)
- [ ] Production URLs use HTTPS only
- [ ] OAuth consent screens show correct app name and logo
- [ ] Privacy policy and Terms of Service pages exist
- [ ] Test users removed from OAuth consent screen (for public launch)
- [ ] Rate limiting enabled on OAuth endpoints
- [ ] CSRF protection enabled

### **Testing:**
- [ ] Test Google OAuth on production domain
- [ ] Test Facebook OAuth (if implemented)
- [ ] Test GitHub OAuth (if implemented)
- [ ] Test LinkedIn OAuth (if implemented)
- [ ] Verify user creation in database
- [ ] Verify JWT tokens are issued correctly
- [ ] Test logout functionality
- [ ] Test account linking (existing email + OAuth)

### **User Experience:**
- [ ] OAuth buttons styled consistently
- [ ] Loading states during OAuth flow
- [ ] Error messages are user-friendly
- [ ] Success redirect to dashboard
- [ ] First-time user onboarding flow

### **Compliance:**
- [ ] Privacy policy mentions OAuth data collection
- [ ] Terms of service updated
- [ ] DPDP Act 2023 consent logs for OAuth users
- [ ] Data export includes OAuth profile data
- [ ] Account deletion removes OAuth links

---

## 📊 Cost Breakdown (All Free)

| Provider | Setup Time | Free Tier | Cost |
|----------|------------|-----------|------|
| Google OAuth | 15 min | Unlimited | $0 |
| Facebook OAuth | 20 min | Unlimited | $0 |
| GitHub OAuth | 10 min | Unlimited | $0 |
| LinkedIn OAuth | 15 min | Unlimited | $0 |

**Total Cost: $0**

---

## 🚨 Common Issues & Solutions

### Issue 1: "Redirect URI mismatch"
**Solution:** Make sure the redirect URI in your OAuth app settings EXACTLY matches the one in your code (including http/https, trailing slash, etc.)

### Issue 2: "App not verified" warning
**Solution:** For Google, submit your app for verification after testing. For Facebook, make sure app is in "Live" mode.

### Issue 3: "Invalid client ID"
**Solution:** Double-check you copied the correct Client ID and it's in the right environment variable.

### Issue 4: OAuth works on localhost but not production
**Solution:** Make sure you added production URLs to authorized origins/redirects in OAuth console.

---

## 📝 Post-Implementation Tasks

### **Week 1:**
- [ ] Monitor OAuth login success rate
- [ ] Check for error logs
- [ ] Verify user data is being saved correctly
- [ ] Test on mobile devices

### **Week 2:**
- [ ] Add analytics tracking for OAuth logins
- [ ] A/B test OAuth button placement
- [ ] Collect user feedback
- [ ] Optimize OAuth flow based on data

### **Month 1:**
- [ ] Review OAuth provider usage (which is most popular?)
- [ ] Consider adding more providers if needed
- [ ] Update documentation
- [ ] Train support team on OAuth issues

---

## 🎯 Recommended Implementation Order

### **For MindGuard AI:**

1. **Now (Development):**
   - ✅ Keep current email/password auth
   - ✅ Keep phone OTP auth
   - ⏸️ Skip OAuth for now

2. **Before Beta Launch:**
   - ✅ Implement Google OAuth (most popular in India)
   - ⏸️ Skip Facebook/GitHub/LinkedIn

3. **After Beta Feedback:**
   - ✅ Add Facebook OAuth (if users request it)
   - ⏸️ Add GitHub OAuth (if developer users request it)
   - ⏸️ Add LinkedIn OAuth (if corporate users request it)

4. **Production Launch:**
   - ✅ Google OAuth fully tested
   - ✅ All OAuth flows working
   - ✅ Analytics tracking enabled

---

## 💡 Pro Tips

1. **Start with Google only** - It's the most popular and easiest to implement
2. **Test thoroughly on localhost first** - Don't rush to production
3. **Use test accounts** - Create dedicated test Gmail accounts
4. **Monitor error logs** - OAuth failures are common, log everything
5. **Have a fallback** - Always keep email/password login as backup
6. **Document everything** - Save your OAuth app credentials securely

---

## 📞 Support Resources

- **Google OAuth Docs**: https://developers.google.com/identity/protocols/oauth2
- **Facebook Login Docs**: https://developers.facebook.com/docs/facebook-login
- **GitHub OAuth Docs**: https://docs.github.com/en/developers/apps/building-oauth-apps
- **LinkedIn OAuth Docs**: https://learn.microsoft.com/en-us/linkedin/shared/authentication/authentication

---

**Last Updated:** April 2026  
**Status:** Ready for implementation before production launch  
**Priority:** Medium (implement after core features are stable)
