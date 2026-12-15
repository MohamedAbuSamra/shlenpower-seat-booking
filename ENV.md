# Environment runbook

Tunables live in **local** env files. Secrets never belong in git.

| Profile | File (gitignored) | Typical use |
| --- | --- | --- |
| `development` | `.env.development` (+ `apps/web/.env.development`) | Day-to-day local |
| `local` | `.env.local` | LAN overrides |
| `production` | `.env` | Prod-shaped local runs |

Committed templates only: `.env.example`, `apps/web/.env.example` (placeholders — no real passwords).

```bash
cp .env.example .env.development
cp apps/web/.env.example apps/web/.env.development
# Set POSTGRES_PASSWORD, then fix DATABASE_URL to match.
```

## Security

- **Do not commit** `.env`, `.env.development`, `.env.local`, or any file with real DB/Redis/Neon passwords.
- `.env.example` uses `REPLACE_ME` / empty password — fill only in gitignored copies.
- API code **requires** `DATABASE_URL` and `REDIS_URL` (no password baked into source).
- Compose: `npm run compose:up` loads `.env.development` for interpolation — passwords stay off the compose YAML in git.
- Neon / Render: paste `DATABASE_URL` in the host dashboard (`sync: false` in `render.yaml`). Rotate if a real secret was ever pasted into a commit or chat.
- Git history was rewritten (filter-repo + force-push) to remove the old local demo password the local demo DB password. Neon `DATABASE_URL` was never in git; keep rotating it in Neon/Render if it was ever shared outside the Dashboard.

## npm

```bash
npm run dev:api / dev:web          # development profile via scripts/run-with-env.js
npm run compose:up                 # docker compose --env-file .env.development up --build
npm run build:dev | build:local | build:prod
npm run verify
```

The runner **never overrides** variables already set (Docker / Render / CI win).

## Variables

### Secrets (required — set locally)

| Key | Notes |
| --- | --- |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Compose Postgres |
| `DATABASE_URL` | Full Postgres URL (required at API runtime) |
| `REDIS_URL` | Redis URL (required at API runtime) |

### Connections (non-secret)

| Key | Default |
| --- | --- |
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

`npm run compose:up` → `docker compose --env-file .env.development up --build`. Services rebuild `DATABASE_URL` with the `postgres` hostname; Redis points at `redis`. No passwords in `docker-compose.yml`.

## Render

- `DATABASE_URL` (Neon) is set **only** in the Render Dashboard / Blueprint prompt (`sync: false` in `render.yaml`). It is never committed.
- Booking tunables and `NEXT_PUBLIC_*` are declared in `render.yaml` (non-secret) and can be overridden in the Dashboard.
- Redis comes from the linked Render Key Value service (`REDIS_URL` fromService).
- Do not upload a full `.env` file into the repo for Render — paste secrets in Dashboard → Environment.
