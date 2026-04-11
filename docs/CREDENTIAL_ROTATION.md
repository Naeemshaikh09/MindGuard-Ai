# Credential Rotation Guide

The following credentials were exposed in a development session and must be rotated
before this project goes to production. Git history is clean (`.env` was always gitignored),
but rotate as a precaution.

## Credentials to Rotate

### 1. MongoDB Atlas
- Go to: Atlas Dashboard → Database Access → Edit user `mindguard`
- Change password → Update connection string in your deployment env vars

### 2. Gemini API Key
- Go to: https://aistudio.google.com/app/apikey
- Delete the exposed key → Create new key
- Update `GEMINI_API_KEY` in your deployment env vars

### 3. Twilio (WhatsApp)
- Go to: https://console.twilio.com → Account → API Keys & Tokens
- Rotate Auth Token → Update `TWILIO_AUTH_TOKEN` in your deployment env vars
- `TWILIO_ACCOUNT_SID` is a public identifier — no rotation needed

### 4. Gmail App Password
- Go to: Google Account → Security → 2-Step Verification → App Passwords
- Revoke the exposed app password → Generate a new one
- Update `ALERT_EMAIL_PASSWORD` in your deployment env vars

### 5. JWT Secrets
- Generate new values:
  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```
- Update `JWT_SECRET` and `JWT_REFRESH_SECRET` in your deployment env vars
- Note: rotating JWT secrets will invalidate all active user sessions

### 6. Encryption Key
- Generate a new value:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- Update `ENCRYPTION_KEY` in your deployment env vars
- Warning: rotating this key will make previously encrypted fields (bank details, PAN)
  unreadable. Decrypt all sensitive fields before rotating, or accept data loss.

## After Rotation

1. Update all env vars in your deployment platform (Railway/Render/Heroku/VPS)
2. Redeploy the API and worker
3. Test `/api/ready` returns `{ "status": "ready" }` after deploy
4. Delete this file or move it to a private location once rotation is complete

## Setting GitHub Actions Secrets

Go to: GitHub repo → Settings → Secrets and variables → Actions → New repository secret

Add these secrets for the integration test job to run:
- `MONGODB_URI` — Atlas connection string (test cluster recommended)
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `ENCRYPTION_KEY`
- `ADMIN_USERNAME`
- `GEMINI_API_KEY` (optional — tests skip AI calls if not set)
