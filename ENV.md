# Environment runbook

Three local profiles (same idea as Daqayeq). Copy `.env.example` to the file for the profile you need. Files are gitignored.

| Profile | File | Typical use |
| --- | --- | --- |
| `development` | `.env.development` | Day-to-day local API/web against Docker Postgres/Redis or Neon staging |
| `local` | `.env.local` | LAN overrides (phone/tablet hitting your Mac) |
| `production` | `.env` | Prod-shaped values when running built artifacts locally |

## npm (uses `scripts/run-with-env.js`)

```bash
npm run dev:api          # development → Nest watch
npm run dev:api:local
npm run dev:web          # development → Next dev
npm run dev:web:local

npm run build:dev        # build all workspaces under development env
npm run build:local
npm run build:prod

npm run start:api:dev    # run built API with development env
npm run start:api        # production profile
npm run start:web

npm run verify           # contracts + api + web build (type/build gate)
```

The runner **does not override** variables already present in `process.env`. Docker Compose, Render, Fly, and CI keep injecting env the way they do today — wrapping a start command with the runner is safe.

## Docker Compose (review path)

`docker compose up --build` sets `DATABASE_URL` / `REDIS_URL` / `PORT` / `NEXT_PUBLIC_API_URL` in `docker-compose.yml`. No `.env` file required.

## Render / Neon (free demo)

Blueprint `render.yaml` sets service env. Paste Neon `DATABASE_URL` when Render asks. Redis comes from the free Key Value instance. Do not commit the Neon URL.

## Variables

| Key | Who reads it | Notes |
| --- | --- | --- |
| `DATABASE_URL` | API, migrate, seed, workers | Default local: `postgres://USER:PASSWORD@localhost:5432/booking` |
| `REDIS_URL` | API, workers, rate limit, BullMQ | Default `redis://localhost:6379` |
| `PORT` | API / Next | API default `3001`; Compose nginx fronts `:8080` |
| `INSTANCE_ID` | API logs | Distinguishes api1/api2 |
| `WORKER_ID` | Worker logs | |
| `CORS_ORIGIN` | API | Comma-separated; omit locally for permissive CORS |
| `NEXT_PUBLIC_API_URL` | Web (build-time) | Browser calls this host |
| `API_BASE_URL` | Jest / load scripts | Defaults to `http://localhost:8080` |
| `SHLENPOWER_ENV` | Set by runner | `development` \| `local` \| `production` |

Startup banner from the runner prints profile name and **hosts only** (never passwords).
