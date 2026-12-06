# Kavin M – Immersive 3D Engineering Portfolio & Secure Admin CMS

A responsive **Three.js / React Three Fiber** 3D engineering portfolio and server-secured CMS built for **Kavin M** (First-Year B.E. Electronics & Communication Engineering student at KPR Institute of Engineering and Technology).

## Architecture Overview

- **Source & Static Hosting**: GitHub (`kavin236/kavin-engineering-portfolio`) + **GitHub Pages** automated via [deploy-pages.yml](file:///C:/Users/kavin/.gemini/antigravity/scratch/kavin-portfolio/.github/workflows/deploy-pages.yml).
- **Public Independence**: All 6 project visuals and 7 verified `.jpg` certificates are bundled under `frontend/public/` so public visitors can inspect the entire portfolio independently with no local server or backend required.
- **Cloud Backend (`backend/` & `supabase/`)**: FastAPI (`backend/Dockerfile` / `backend/render.yaml`) or Supabase (`supabase/`) for server-side Admin authentication, 3-attempt lockout, automatic `.jpg` conversion uploads, LinkedIn webhook sync, and `kavin236k@gmail.com` security alerts.

---

## 1. Local Development

```powershell
# Backend
cd backend
.\.venv\Scripts\python.exe manage_admin.py init-secrets
.\.venv\Scripts\python.exe manage_admin.py set-password
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# Frontend
cd ../frontend
npm.cmd install
npm.cmd run dev
```

---

## 2. GitHub Pages + Cloud Backend Setup

1. In GitHub repository **Settings → Pages**, set **Source** to **GitHub Actions**.
2. Push to `main` — GitHub Actions automatically runs backend tests (`pytest -v`), builds `frontend/dist/`, and deploys to GitHub Pages (preserving the existing live site if any check fails).
3. To enable live Admin Login on the published site, deploy `backend/` to an HTTPS host (Render/Railway/Supabase), set `ALLOWED_ORIGINS=https://kavin236.github.io`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, and set repository variable `VITE_API_BASE_URL` in GitHub **Settings → Secrets and variables → Actions → Variables**.
