# GitHub Actions Secrets Setup

Go to: **GitHub repo → Settings → Secrets and variables → Actions → New repository secret**

Add these secrets for the CI/CD workflow to pass:

## Frontend Secrets (used in build)

| Secret Name | Value | Where to get |
|-------------|-------|--------------|
| `NEXT_PUBLIC_API_URL` | `https://your-backend.com/api` | Your deployed backend URL |
| `NEXT_PUBLIC_SOCKET_URL` | `https://your-backend.com` | Your deployed backend URL |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | `rzp_test_...` | razorpay.com → Settings → API Keys |
| `NEXT_PUBLIC_DAILY_DOMAIN` | `your-subdomain` | daily.co → Dashboard |
| `NEXT_PUBLIC_ADMIN_USERNAME` | `mindguard_admin_2026` | Same as backend ADMIN_USERNAME |

## Backend Secrets (for deployment)

| Secret Name | Value |
|-------------|-------|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Random 64-char string |
| `GEMINI_API_KEY` | Google AI Studio key |
| `ALERT_EMAIL` | Gmail address |
| `ALERT_EMAIL_PASSWORD` | Gmail App Password |
| `DAILY_API_KEY` | daily.co API key |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay secret |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook secret |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `ENCRYPTION_KEY` | 64-char hex string |
| `ADMIN_USERNAME` | Your admin username |

## For Development (local)

Copy the example files:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
```
Then fill in your values.
