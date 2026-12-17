# Final test report

## Completed

- Added operator registration and removed fixed demo password bypasses/role escalation.
- Made MySQL schema setup explicit and made volatile fallback status/data loss visible.
- Persisted simulated readings, detection results, and one daily estimated energy row per zone; authenticated measurement submissions are validated and analyzed.
- Removed fabricated ML-metrics fallback; inference responses identify model versus rule fallback.
- Added runtime setting validation/application, better API error/status handling, CSV formula-injection escaping, responsive navigation/tables, and visible API errors.
- Remediated npm advisories: Next.js `15.3.3` → `15.5.31`, consolidated Next's vulnerable nested PostCSS `8.4.31` onto patched `8.5.32`, and updated transitive `semver` and `sharp` to `7.8.6` and `0.35.6`.
- Added setup, API, ML/calculation, and audit documentation.

## Files changed

- Root: `.env.example`, `.gitignore`, `README.md`, `AUDIT_REPORT.md`, this report; removed zero-byte `backend/{`.
- Backend: `package.json`, `package-lock.json`; `src/config/{database,env}.js`; `src/server.js`; `src/controllers/{authController,compressorController}.js`; `src/routes/{alerts,analytics,detection,recommendations,reports,sensorReadings,settings}.js`; `src/services/{mlService,simulationService}.js`; `src/utils/lossCalculator.js`; added `test/{database,lossCalculator,mlService}.test.js`.
- Database: `database/seed.sql` (removed published demo user/password hashes; schema unchanged).
- Frontend: `package.json`, `package-lock.json`, `next.config.js`, `services/api.ts`, `components/Sidebar.tsx`, `app/(app)/layout.tsx`, `app/login/page.tsx`, and the dashboard, alerts, compressors, detection, energy, financial, recommendations, settings, and simulation pages. Next.js generated `frontend/next-env.d.ts` during build.
- ML: `main.py`, `datasets/generator.py`, `detection/detector.py`, `preprocessing/feature_engineer.py`, `training/train.py`, regenerated `models/metrics.json`; added `tests/test_detection.py`. Model joblib files and the sample held-out CSV were retained.
- Documentation: `docs/API.md`, `docs/ML_AND_CALCULATIONS.md`.

## Tests and observed results

| Check | Result |
|---|---|
| `npm.cmd ci` from `frontend` and `backend` | **Pass** — both lockfiles installed; each reported 0 vulnerabilities |
| `npm.cmd --prefix backend test` | **Pass** — 5 tests |
| Backend `node --check` over `backend/src/**/*.js` | **Pass** |
| `npm.cmd --prefix frontend run build` | **Pass** — Next.js 15.5.31 production build and TypeScript checks |
| `npm.cmd --prefix frontend audit` / `npm.cmd --prefix backend audit` | **Pass** — 0 vulnerabilities in each project |
| Final npm advisory scan | **Pass** — no known CVEs for the resolved versions of Next.js, PostCSS, semver, and sharp |
| `python -m unittest discover -s tests -v` from `ml-engine` | **Pass** — 2 tests; saved models loaded |
| `python training\train.py` from `ml-engine` | **Pass** — generated 8,000 samples; 6,400 train / 1,600 held-out test; see ML metrics below |
| `git diff --check` | **Pass** — no whitespace errors |
| Local service health | **Pass** — FastAPI online/models loaded; Express online; Next.js login returned HTTP 200 |
| API walkthrough | **Pass** — account registration/login and role constraint, profile privacy, dashboard, model metrics, sudden-leak detection, measured sensor submission/history, detection history, energy/financial analytics, alerts, recommendations, runtime settings, compressor CRUD, CSV export, and frontend API proxy |

### Regenerated held-out synthetic evaluation

- Isolation Forest: accuracy **0.9531**, precision **0.8630**, recall **0.9979**, F1 **0.9255**, ROC AUC **0.9982**.
- Random Forest: accuracy **0.9994**, macro precision **0.9985**, macro recall **0.9990**, macro F1 **0.9987**, one-vs-rest ROC AUC **1.0000**.
- This is a held-out split from a synthetic generator, not evidence of industrial performance. See [ML notes](docs/ML_AND_CALCULATIONS.md).

## Remaining limitations / blockers

- **MySQL was not verified.** Local connection attempt returned `ER_ACCESS_DENIED_ERROR`; successful API tests used `volatile-memory`. Supply valid MySQL credentials and start MySQL to verify persistent behavior. The API does not auto-create/alter schemas. Run the seed only against a fresh disposable demo database.
- Simulator/seed/model inputs are synthetic; no physical sensor, PLC, historian, or external industrial integration is configured. The sensor API was exercised using local test values only.
- Fine-grained authorization, account recovery, email verification, and rate limiting remain out of scope. Registration creates `Operator` users.
- `npm ci` reports a Recharts 2.x maintenance warning; it was not upgraded to Recharts 3 because that is a major-version migration outside this security patch.
- Automated browser E2E did not run: the available browser automation runtime had no Chromium executable. Production build and HTTP/API flow checks succeeded.
- The repository contains no verified screenshots; README leaves a section for adding them.

## Environment variables

Backend `.env` variables: `PORT`, `HOST`, `NODE_ENV`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `ML_ENGINE_URL`, `CORS_ORIGINS`, `DEFAULT_ELECTRICITY_TARIFF`, `DEFAULT_CO2_FACTOR`, `DEFAULT_COMPRESSOR_SEC`, `SIMULATION_INTERVAL_MS`, and `ALERT_COOLDOWN_MINUTES`.

Frontend `frontend/.env.local`: optional `BACKEND_API_URL` (defaults to `http://127.0.0.1:5000`). Python service: optional `ML_HOST` and `ML_PORT` (defaults to `127.0.0.1:5001`). `JWT_SECRET` is mandatory in production. Keep the existing ignored `backend/.env`; do not overwrite it. Persistent data requires reachable MySQL with matching credentials and the schema installed.

## Exact local startup commands (PowerShell)

Run each service in its own terminal. For a clean Python setup:

```powershell
# Terminal 1: ML service
Set-Location ml-engine
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe main.py
```

```powershell
# Terminal 2: API
Set-Location backend
npm.cmd ci
npm.cmd run dev
```

```powershell
# Terminal 3: frontend
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Optional persistent MySQL setup for a fresh local demo database:

```powershell
cmd /c "mysql -u root -p < database\schema.sql"
cmd /c "mysql -u root -p compressed_air_db < database\seed.sql"
```

The seed may update matching demo rows; do not run it on existing/production data. Open `http://127.0.0.1:3000`, register an account, and verify `http://127.0.0.1:5000/api/health` reports `storage: "mysql"` before treating data as persistent.

## Git commands for review and publication

No commit or push was performed. Review the worktree and staged diff before publishing:

```powershell
git status
git diff --check
git add -A
git diff --cached --check
git diff --cached
git commit -m "Complete compressed-air loss detection system" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
$branch = git branch --show-current
git push origin $branch
```
