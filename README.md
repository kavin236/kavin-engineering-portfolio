# Kavin M – Immersive 3D Engineering Portfolio & Secure Admin CMS

A responsive **Three.js / React Three Fiber** 3D engineering portfolio and server-secured CMS built for **Kavin M** (First-Year B.E. Electronics & Communication Engineering student at KPR Institute of Engineering and Technology).

## Production Hosting Architecture

- **Source Repository**: GitHub (`kavin236/kavin-engineering-portfolio`) with CI checks ([ci.yml](file:///C:/Users/kavin/.gemini/antigravity/scratch/kavin-portfolio/.github/workflows/ci.yml)).
- **Frontend Hosting**: **Vercel** ([vercel.json](file:///C:/Users/kavin/.gemini/antigravity/scratch/kavin-portfolio/vercel.json)) automatically builds `frontend/` on every push to `main` and preserves the previous production deployment if a build fails.
- **Public Independence**: All 6 project visuals and 7 verified `.jpg` certificates are bundled under `frontend/public/` so the public portfolio renders independently even without an active backend.
- **Managed Cloud Backend**: Deploy `backend/Dockerfile` to **Railway** or **Render** (or use **Supabase** in `supabase/`) over HTTPS for server-side Admin authentication, 3-attempt login lockout, JPG conversion uploads, and `kavin236k@gmail.com` security alert emails via Resend/SMTP.

---

## 1. Vercel Deployment Configuration

1. Import `kavin236/kavin-engineering-portfolio` into **Vercel** (uses root [vercel.json](file:///C:/Users/kavin/.gemini/antigravity/scratch/kavin-portfolio/vercel.json) automatically).
2. Suggested project name: `kavin-engineering-portfolio` (`kavin-portfolio.vercel.app` is already taken; `kavin-engineering-portfolio.vercel.app` and `kavin-m-portfolio.vercel.app` were checked as available).
3. In Vercel **Project Settings → Environment Variables**, set `VITE_API_BASE_URL` to your HTTPS cloud backend URL (e.g., `https://your-backend.up.railway.app`) for Admin Login & live CMS edits.

---

## 2. Cloud Backend Environment Variables

Set these strictly on your cloud backend host (never commit `.env` to GitHub):

- `ENVIRONMENT=production`
- `COOKIE_SECURE=true`
- `COOKIE_SAMESITE=none`
- `TRUST_PROXY_HEADERS=true`
- `ADMIN_USERNAME=Kavin M`
- `ADMIN_PASSWORD_HASH=<scrypt hash generated via manage_admin.py>`
- `JWT_SECRET=<random 48+ char secret>`
- `RECOVERY_SECRET=<random 48+ char secret>`
- `WEBHOOK_SYNC_SECRET=<random 36+ char secret>`
- `ALERT_EMAIL=kavin236k@gmail.com`
- `RESEND_API_KEY=<your Resend API key>` (or `SMTP_*`)
- `ALLOWED_ORIGINS=https://kavin-engineering-portfolio.vercel.app`
- `FRONTEND_ADMIN_URL=https://kavin-engineering-portfolio.vercel.app/#/admin`

---

## 3. Local Verification

```powershell
# Backend security tests
cd backend
.\.venv\Scripts\python.exe -m pytest -v

# Frontend Vercel production build test
cd ../frontend
$env:VERCEL="1"; npm.cmd run build
```
