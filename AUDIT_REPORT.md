# Repository audit

Scope: inspected the checked-in frontend, Express API, MySQL schema/seed, Python inference/training pipeline, model artifacts, configuration, and project files. Initial worktree was clean. Local `backend/.env` was not read or modified; it is ignored by Git.

## Critical

- **Authentication had fixed demo passwords, a password-verification bypass, and public role assignment.** Removed the bypass and seeded demo accounts; registration now validates input, hashes passwords, and always assigns `Operator`. Added registration to the UI and removed prefilled credentials.
- **The ML metrics endpoint fabricated success-shaped metrics when Python was offline.** Removed the hard-coded fallback; the endpoint now reports unavailable, while inference fallback is clearly identified in response and logs.
- **Configuration included a committed weak JWT secret and `root` database password in `.env.example`, with unsafe backend defaults.** Replaced credentials with placeholders, removed the static JWT default, require a production secret, and use an ephemeral development key if none is configured.

## High

- **MySQL schema was applied at application startup and every DDL error was swallowed.** Startup now tests connectivity only; database setup is explicit and documented. Existing schemas are not silently changed.
- **The in-memory fallback claimed relational persistence but did not correctly apply several updates, inserts, or projections.** Added a bounded SQL subset for application reads/writes, including projections and CRUD; health reports `volatile-memory` and logs that writes are lost.
- **Simulation generated telemetry without storing readings, detections, or daily estimates.** Simulator cycles now persist these records and update a daily estimate per zone. The authenticated sensor submission path validates and persists measurements and inference results.
- **Financial UI divided all historical cost by an assumed seven days; some labels implied real efficiency/savings.** Added a recent seven-day projection and corrected dashboard/energy labels to say estimated or emissions.

## Medium

- API inputs and mutations had weak validation and success responses for missing resources. Added bounds/status validation and 400/404 responses for detection, compressor, settings, alerts, recommendations, and report export.
- Frontend pages swallowed API errors. Added a dismissible application-level error notice; login/register errors are not redirected away by the API interceptor.
- Metrics UI presented stale hard-coded values and did not distinguish synthetic evaluation. It now consumes only the ML service metrics and discloses the synthetic data source.
- Settings could return success when a key did not exist and did not apply runtime changes. Added editable-key/value validation and runtime updates for tariff, emission factor, SEC, cooldown, and simulation interval.
- Manual sensor ingestion did not run inference or update loss summaries. It now validates and returns a saved reading, detection, and daily estimate.

## Low

- Removed tracked zero-byte `backend/{` artifact; retained the model files and test sample CSV because inference/training use them.
- Expanded ignore rules for local environments, caches, coverage, and logs. Existing local environment files remain untracked.
- Added repository setup, API, ML/calculation, audit, and final test documentation.

## Remaining risks / limitations

- The local MySQL connection failed with `ER_ACCESS_DENIED_ERROR`; this run verified only volatile in-memory storage. Persistent MySQL behavior and schema setup still require valid local credentials and a MySQL instance.
- All included plant fixtures and model data are synthetic. The test metrics are not industrial validation; real hardware, site baselines, and independently labeled validation data are absent.
- Public self-registration is available and all registered accounts receive `Operator`. Fine-grained authorization policies, account recovery, email verification, and rate limiting remain unimplemented.
- Automated browser E2E was not completed because the browser automation runtime lacked its Chromium executable. Production build and HTTP/API flow checks passed.
