# React + Django + PostgreSQL Auth Portal

Full-stack authentication starter featuring a **React (Vite)** login/signup UI, a **Django REST Framework + SimpleJWT** backend API, and **PostgreSQL / cloud PostgreSQL** database configuration (Supabase, Neon, Render, Railway, AWS RDS, or local PostgreSQL, with zero-config SQLite fallback for local testing).

## Project Structure

- `backend/` — Django 6 + DRF + SimpleJWT authentication service (`accounts` app)
  - `POST /api/auth/signup/` — Register with `full_name`, `email`, `password`, `confirm_password`
  - `POST /api/auth/login/` — Sign in with `email` and `password`
  - `POST /api/auth/token/refresh/` — Rotate/refresh JWT access token
  - `POST /api/auth/logout/` — Blacklist refresh token
  - `GET /api/auth/me/` — Get current authenticated user profile
  - `GET /api/auth/health/` — API & active database connectivity check
- `frontend/` — React 19 + React Router 7 + Vite UI (`/login`, `/signup`, `/dashboard`)

## 1. Configure PostgreSQL (Local or Cloud)

Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`:

- **Supabase (Transaction Pooler, port 6543)**:
  ```env
  DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require
  DB_CONN_MAX_AGE=0
  DB_DISABLE_SERVER_SIDE_CURSORS=True
  ```
- **Neon / Render / Railway**:
  ```env
  DATABASE_URL=postgresql://<user>:<password>@<host>/<dbname>?sslmode=require
  ```
- **Local PostgreSQL**:
  ```env
  DATABASE_URL=postgresql://postgres:postgres@localhost:5432/auth_app
  ```

> If `DATABASE_URL` (and `POSTGRES_DB`) are omitted, Django falls back to local `backend/db.sqlite3` for quick local testing.

## 2. Run the Backend (Django)

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver
```

Backend API runs at `http://127.0.0.1:8000`.

## 3. Run the Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api/*` requests to `http://127.0.0.1:8000`.
