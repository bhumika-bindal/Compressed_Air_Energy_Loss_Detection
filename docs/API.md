# REST API summary

Base URL: `http://127.0.0.1:5000/api`. Except for health and authentication endpoints, calls require `Authorization: Bearer <JWT>`. JSON endpoints use `Content-Type: application/json`.

## Authentication and health

| Method | Path | Auth | Behavior |
|---|---|---|---|
| GET | `/health` | No | API status, port, and active storage mode |
| POST | `/auth/register` | No | `{ email, password, full_name, department? }`; password 12-128 chars; role is assigned as `Operator` |
| POST | `/auth/login` | No | `{ email, password }`; returns token and public user profile |
| GET | `/auth/profile` | Yes | Current user's public profile; password hash is not returned |

## Plant data and live telemetry

| Method | Path | Auth | Behavior |
|---|---|---|---|
| GET | `/dashboard` | Yes | Dashboard KPIs, 7-day trend, zones, alerts, and simulator status |
| GET | `/compressors` | Yes | Compressor list; optional `status`, `search` filters |
| GET | `/compressors/:id` | Yes | Compressor and connected zones |
| POST | `/compressors` | Yes | Create compressor |
| PUT | `/compressors/:id` | Yes | Update compressor |
| DELETE | `/compressors/:id` | Yes | Delete compressor; database foreign keys retain related rows and null their compressor reference |
| GET | `/zones` | Yes | Monitoring zones with compressor names |
| GET | `/zones/:id` | Yes | One zone |
| GET | `/sensors` | Yes | Configured sensor inventory |
| GET | `/sensor-readings?zoneId=&limit=` | Yes | Stored telemetry history |
| POST | `/sensor-readings` | Yes | Requires `zone_id`, pressure, airflow, power, temperature, production load, and runtime; validates, persists, analyzes, and estimates daily loss |
| GET | `/simulation/status` | Yes | Simulator state and cycle count |
| GET | `/simulation/live` | Yes | Latest in-memory telemetry and inference snapshot |
| POST | `/simulation/start` | Yes | Start generation loop |
| POST | `/simulation/stop` | Yes | Stop generation loop |
| POST | `/simulation/trigger` | Yes | `{ "scenario": "normal" \| "zone03_sudden_leak" \| "zone07_gradual_decay" \| "off_shift_idle" }`; runs an immediate cycle |

## Detection and analytics

| Method | Path | Auth | Behavior |
|---|---|---|---|
| GET | `/detection/results?zoneId=&latest=1` | Yes | Latest inference cache when `latest=1`; otherwise persisted results |
| POST | `/detection/analyze` | Yes | Analyze one validated telemetry reading and return ML or labeled rule fallback |
| GET | `/detection/metrics` | Yes | Saved held-out model evaluation; returns 503 if the ML service is unavailable |
| GET | `/analytics/energy-loss?zoneId=&days=` | Yes | Stored daily energy/cost/CO2e estimates |
| GET | `/analytics/financial-loss` | Yes | Zone totals and a recent seven-day average projection |
| GET | `/analytics/air-loss` | Yes | Live zone snapshot and recent stored estimates |

Detection response values are model scores/estimates, not calibrated industrial probabilities. When the Python service is unavailable, analysis continues with the physics-rule fallback and returns `engine: "rule-fallback"`, `ml_engine_available: false`, and a `fallback_reason`.

## Operations, reports, and settings

| Method | Path | Auth | Behavior |
|---|---|---|---|
| GET | `/alerts?severity=&status=` | Yes | Filterable alerts |
| PUT | `/alerts/:id/acknowledge` | Yes | Acknowledge an alert |
| PUT | `/alerts/:id/resolve` | Yes | Resolve an alert |
| GET | `/recommendations?status=&priority=` | Yes | Filter maintenance recommendations |
| PUT | `/recommendations/:id` | Yes | Set status to `PENDING`, `SCHEDULED`, `IN_PROGRESS`, or `RESOLVED` |
| GET | `/reports/summary` | Yes | System report summary |
| GET | `/reports/export?type=energy\|alerts\|recommendations\|compressors&format=csv\|json` | Yes | Download report; CSV cells are escaped against formula injection |
| GET | `/settings` | Yes | Read editable calculation/simulation settings |
| PUT | `/settings/:key` | Yes | `{ "value": number }`; validates supported keys and value ranges |

All responses use HTTP error status codes for invalid input, unauthorized access, missing resources, or unavailable ML metrics. The API uses the configured MySQL database when reachable; `GET /health` reports `storage: "volatile-memory"` when it falls back to in-process demo storage.
