# Kavin M – Immersive 3D Engineering Portfolio & Secure Admin CMS

A responsive **Three.js / React Three Fiber** 3D portfolio and server-secured CMS built for **Kavin M** (First-Year B.E. Electronics & Communication Engineering student at KPR Institute of Engineering and Technology).

## Architecture Overview

- **`frontend/` (React 19 + Vite + Three.js / React Three Fiber)**:
  - Interactive 3D metallic shield with beveled center star, mouse-tracked rotation, floating 3D electronic components (resistor, electrolytic capacitor, microcontroller), interactive 3D circuit board, live time-domain oscilloscope monitor, and 3D hardware project simulations (with automatic WebGL / mobile reduced-motion fallback).
  - Deployable as a static production build to **GitHub Pages** via [deploy-pages.yml](file:///C:/Users/kavin/.gemini/antigravity/scratch/kavin-portfolio/.github/workflows/deploy-pages.yml).
- **`backend/` (FastAPI + SQLite / Docker)**:
  - Server-side `scrypt` password hashing, `HttpOnly` JWT session cookies, double-submit CSRF tokens, persistent 3-attempt login lockout, IP sliding-window rate limiting, one-time email recovery tokens, multi-format certificate uploads (`PNG`, `JPG`, `WEBP`, `GIF`, `BMP`, `AVIF`, `PDF`), and security alert emails (`"Security Alert – Portfolio Admin Login"`) to `kavin236k@gmail.com`.
- **`supabase/` (Managed Cloud Option)**:
  - [001_portfolio_schema.sql](file:///C:/Users/kavin/.gemini/antigravity/scratch/kavin-portfolio/supabase/migrations/001_portfolio_schema.sql): Postgres schema, public read-only / admin write-only Row-Level Security (RLS), and `portfolio-assets` Storage policies.
  - [admin-auth-guard/index.ts](file:///C:/Users/kavin/.gemini/antigravity/scratch/kavin-portfolio/supabase/functions/admin-auth-guard/index.ts): Edge Function enforcing server-side 3-attempt lockout and Resend security alert emails.

---

## 1. Local Development Setup

### Backend
```powershell
cd backend
.\.venv\Scripts\python.exe manage_admin.py init-secrets
.\.venv\Scripts\python.exe manage_admin.py set-password
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173` for the public portfolio and `http://localhost:5173/#/admin` for the Admin Dashboard.

---

## 2. Permanent Cloud Hosting (No Local Computer Needed)

### A. Publish Frontend to GitHub Pages
1. Authorize GitHub CLI (`gh auth login --web`) and create/push `kavin236/kavin-engineering-portfolio`.
2. In your GitHub repo **Settings → Pages**, set **Source** to **GitHub Actions**.
3. In **Settings → Secrets and variables → Actions → Variables**, add `VITE_API_BASE_URL` pointing to your HTTPS cloud backend URL.

### B. Host Backend in the Cloud (Free-Tier Notes)
- **Option 1: Supabase** — Free tier includes Postgres DB, Auth, Storage, and Edge Functions (pauses after 7 days of zero traffic unless pinged). Run `supabase/migrations/001_portfolio_schema.sql`, deploy `admin-auth-guard`, and set `RESEND_API_KEY`.
- **Option 2: Render / Railway (FastAPI Container)** — Deploy `backend/Dockerfile` with `backend/render.yaml` over HTTPS (`COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, `TRUST_PROXY_HEADERS=true`, `ALLOWED_ORIGINS=https://kavin236.github.io`), and configure `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `RECOVERY_SECRET`, and `RESEND_API_KEY` or `SMTP_*` in cloud environment variables. Note: Render free web instances spin down after ~15 minutes of inactivity and wake in ~30 seconds on request, and free disks require persistent volume or external DB/Storage if upgraded.

---

## 3. Running Automated Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
