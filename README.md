# AI-Based Compressed-Air Energy Loss Detection & Optimization System

CopressAI is a local web application for monitoring compressor zones, analyzing submitted or simulated telemetry, estimating compressed-air energy loss, and organizing maintenance actions. It combines a Next.js interface, an Express API, a MySQL database (optional for local demo use), and a Python inference service.

> **Data and results notice:** The checked-in seed data, simulator, training set, and model evaluation data are synthetic. Loss, cost, CO2e, and repair payback values are engineering estimates, not measured plant results or guaranteed savings. No physical sensor connection is included.

## Features

- Authenticated operator accounts; public registration creates the least-privileged `Operator` role.
- Compressor and zone inventory, alerts, recommendations, system settings, and CSV/JSON reports.
- Live telemetry simulation with normal, sudden-leak, gradual-leak, and idle-leak scenarios.
- Authenticated sensor submission that is saved, analyzed by the ML service (or explicitly marked rule fallback), and included in daily estimates.
- Hybrid detection using a saved Isolation Forest, Random Forest classifier, and rule-based severity/explanation logic.
- Energy-loss, tariff-cost, and CO2e estimates using configurable SEC, operating hours, tariff, and emission factor.
- Volatile in-memory demo storage when MySQL is not reachable. The API health response exposes the active storage mode.

## Architecture

```text
Browser
  └─ Next.js 15 / React 18 / TypeScript (http://127.0.0.1:3000)
       └─ /api proxy → Express REST API (http://127.0.0.1:5000)
                         ├─ MySQL 8 (persistent, when configured)
                         ├─ Volatile in-memory demo data (fallback; lost on restart)
                         └─ FastAPI ML service (http://127.0.0.1:5001)
                              ├─ Isolation Forest + saved scaler
                              └─ Random Forest leak/fault classifier
```

### Project structure

```text
backend/             Express API, authentication, persistence adapter, tests
database/            MySQL schema and synthetic demo seed data
docs/                REST API and ML/calculation notes
frontend/            Next.js App Router UI and API client
ml-engine/           FastAPI inference, feature engineering, training, models, data
README.md
AUDIT_REPORT.md
FINAL_TEST_REPORT.md
.env.example
.gitignore
```

## Technology

- Frontend: Next.js 15, React 18, TypeScript, Tailwind CSS, Recharts, Axios
- Backend: Node.js, Express 4, MySQL2, bcryptjs, JSON Web Tokens
- ML service: Python, FastAPI, scikit-learn, pandas, NumPy, joblib
- Database: MySQL 8 schema; in-memory seeded fallback for local demonstration only

## Prerequisites

- Node.js 20.9 or later and npm
- Python 3.10 or later and pip
- MySQL 8.0 for persistent storage (optional for the local demo; credentials must be configured)
- Windows PowerShell examples below use `npm.cmd` to work when PowerShell script execution is restricted

## Environment setup

The root `.env.example` contains placeholders and non-secret engineering defaults. Do not copy it over an existing `backend/.env`; preserve that file and edit it only if needed. The ignore rules exclude local `.env` files.

For a new local setup:

```powershell
Copy-Item .env.example backend\.env
```

Edit `backend\.env` and set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and a unique `JWT_SECRET`. In production, `JWT_SECRET` is mandatory. In development without one, the API generates a process-local random key; tokens expire when the process restarts.

The frontend API proxy defaults to `http://127.0.0.1:5000`. To change it, create `frontend\.env.local` with:

```dotenv
BACKEND_API_URL=http://127.0.0.1:5000
```

The backend defaults to `127.0.0.1:5000`; `CORS_ORIGINS` is restricted to the configured frontend origin. The ML service binds to loopback by default. Configure `ML_ENGINE_URL` if the Python service uses a different address.

## Database setup

The API does **not** create or migrate database tables at startup. This prevents a local run from silently applying DDL to an existing database.

For a fresh local MySQL database only:

```powershell
cmd /c "mysql -u root -p < database\schema.sql"
cmd /c "mysql -u root -p compressed_air_db < database\seed.sql"
```

Set the matching database credentials in `backend\.env`, then start the backend. `schema.sql` uses `CREATE DATABASE/TABLE IF NOT EXISTS`. The seed script inserts synthetic demo compressors, zones, alerts, settings, recommendations, and energy records; it has upsert clauses and may update matching demo records. **Do not run the seed script against production or an existing user database. Back up existing data first.**

If MySQL is unavailable or rejects the configured credentials, the API starts with volatile in-memory demonstration data. This mode is useful for a walkthrough, but writes are lost when Express stops and it is not a database substitute.

## Install and run locally

Start the services in separate terminals. Configure MySQL first if persistent storage is required. Start the ML service before exercising model inference; the API can start without it and labels its rule-based fallback in each result.

### 1. Python ML service

```powershell
Set-Location ml-engine
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe main.py
```

The saved model files are included in `ml-engine\models`; training is not required for normal startup. To explicitly retrain and regenerate evaluation artifacts:

```powershell
Set-Location ml-engine
.\.venv\Scripts\python.exe training\train.py
```

### 2. Express backend

```powershell
Set-Location backend
npm.cmd ci
npm.cmd run dev
```

Health check: `http://127.0.0.1:5000/api/health`. Check the `storage` value: `mysql` means persistent MySQL is active; `volatile-memory` means the current process will discard writes on exit.

### 3. Next.js frontend

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open `http://127.0.0.1:3000`. Create an account on the sign-in page; registration enforces a 12-character minimum password and assigns `Operator`.

### Main walkthrough

1. Register and sign in.
2. Open **Live Sensor Monitoring** and trigger a scenario such as **Zone 03 Sudden Leak**.
3. Check **Leak Detection**, **Energy Loss Analytics**, **Financial Impact**, **Recommendations**, and **Alerts**.
4. Submit measured telemetry to `POST /api/sensor-readings` with an authenticated token to exercise the non-simulated input path.
5. Export reports from **Reports & Analytics Export**.

## Testing and builds

```powershell
npm.cmd --prefix backend test
npm.cmd --prefix frontend run build
Set-Location ml-engine
python -m unittest discover -s tests -v
```

The Python training command separately reports metrics on a stratified held-out split. See [ML and calculation notes](docs/ML_AND_CALCULATIONS.md) for what those results do and do not establish.

## API reference

The authenticated endpoints, request shapes, and response behavior are summarized in [docs/API.md](docs/API.md). Authenticated API calls use `Authorization: Bearer <token>`. `GET /api/health` is public.

## Screenshots

Add current screenshots of the local dashboard, live detection, and reports here after running with your own environment. The repository does not include verified product screenshots.

## Security and deployment notes

- Never commit `.env` files, production credentials, or real sensor/customer data.
- Configure a strong `JWT_SECRET`, HTTPS termination, database least-privilege credentials, and network access controls before deployment.
- Public registration creates `Operator` users. Fine-grained role authorization, account recovery, email verification, and rate limiting are not implemented.
- `volatile-memory` is not persistent and should not be used for production.
- The default UI and seed data are demonstration assets; adapt units, baselines, SEC, tariff, emission factor, compressor details, and repair cost assumptions to a verified site before operational decisions.
