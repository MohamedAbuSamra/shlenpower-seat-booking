# Environment runbook

All tunable values live in env files — not hardcoded in app code.

| Profile | File | Typical use |
| --- | --- | --- |
| `development` | `.env.development` (+ `apps/web/.env.development`) | Day-to-day local |
| `local` | `.env.local` | LAN overrides |
| `production` | `.env` | Prod-shaped local runs |

```bash
cp .env.example .env.development
cp apps/web/.env.example apps/web/.env.development
```

## npm

```bash
npm run dev:api / dev:web          # development profile via scripts/run-with-env.js
npm run build:dev | build:local | build:prod
npm run verify
```

The runner **never overrides** variables already set (Docker / Render / CI win).

## Variables

### Connections

| Key | Default (local) |
| --- | --- |
| `DATABASE_URL` | `postgres://USER:PASSWORD@localhost:5432/booking` |
| `REDIS_URL` | `redis://localhost:6379` |
| `PORT` | `3001` (API) |
| `INSTANCE_ID` / `WORKER_ID` | `local-api` / `local-worker` |
| `CORS_ORIGIN` | unset = permissive |
| `API_BASE_URL` | `http://localhost:8080` (tests/load) |

### Booking rules (API)

| Key | Default |
| --- | --- |
| `HOLD_DURATION_MINUTES` | `10` |
| `MAX_SEATS_PER_HOLD` | `6` |
| `SEAT_SECTIONS` | `A,B,C,D,E` |
| `SEAT_ROWS` / `SEAT_NUMBERS` | `10` / `10` |
| `HOLD_RATE_LIMIT` | `10` |
| `HOLD_RATE_WINDOW_SECONDS` | `60` |
| `USER_ID_MAX` | `50` |
| `HEALTH_TIMEOUT_MS` | `2500` |

### Seed

| Key | Default |
| --- | --- |
| `SEED_EVENT_NAME` | `Summer Concert` |
| `SEED_EVENT_STARTS_AT` | `2027-06-20T17:00:00.000Z` (UTC) |
| `SEED_EVENT_TIMEZONE` | `Asia/Amman` |

### Web (`NEXT_PUBLIC_*`)

| Key | Default |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` |
| `NEXT_PUBLIC_POLL_INTERVAL_MS` | `1500` |
| `NEXT_PUBLIC_SEAT_SECTIONS` | `A,B,C,D,E` |
| `NEXT_PUBLIC_USER_ID_MAX` | `50` |
| `NEXT_PUBLIC_MAX_SEATS_PER_HOLD` | `6` |
| `NEXT_PUBLIC_HOLD_DURATION_MINUTES` | `10` |
| `NEXT_PUBLIC_EVENT_NAME` | `Summer Concert` |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | `ar` |

Code entry points: `apps/api/src/config/env.ts`, `apps/web/src/lib/env.ts`.

## Docker Compose

Uses `env_file: .env.development` for APIs/workers/migrate, and overrides `DATABASE_URL` / `REDIS_URL` to the `postgres` / `redis` service hostnames. Web build args take `NEXT_PUBLIC_*` from the shell / `.env.development`.

## Render

Blueprint sets connection + public URLs. Paste Neon `DATABASE_URL` when asked. Add the booking-rule keys in the Render dashboard if you change defaults.
