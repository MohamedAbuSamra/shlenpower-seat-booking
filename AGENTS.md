# Shlenpower seat booking — AGENTS.md

NestJS + Next.js monorepo for the Shlenpower Group event seat-booking take-home.

> Runbooks: [ENV.md](ENV.md) · Design: [DESIGN.md](DESIGN.md) · Human README: [README.md](README.md)

## Stack

| Piece | Tech |
| --- | --- |
| API | NestJS 10 + `pg` + BullMQ + Redis + PostgreSQL |
| Worker | Same API build (`dist/worker.js`) — expiry + waitlist processors |
| Web | Next.js 14 App Router (standalone) |
| Contracts | `@shlenpower/contracts` — shared HTTP shapes / error codes |
| Review deploy | `docker compose up` (2 API + 2 workers + nginx) |
| Demo deploy | Render free + Neon (`render.yaml`); optional Fly configs under `apps/*/fly.toml` |

**Do not rewrite Nest → Express.** Keep Nest + Next + contracts.

## Layout

```
apps/api/src/
  controllers/     HTTP only (BookingController)
  services/        Business rules (BookingService)
  repositories/    SQL only (BookingRepository)
  domain/          Pure helpers (seat-utils)
  modules/         Nest wiring (BookingModule)
  db/              Pool + DatabaseService / transactions
  common/          ApiError, middleware, rate limit, idempotency
  worker/          BullMQ processors → BookingService
apps/web/src/app/              Routes: `/` → `/gate` | `/hall` (route-based rendering)
apps/web/src/components/
  atoms/ molecules/ organisms/ templates/   Atomic design
apps/web/src/hooks/            useLocale, useSessionEmail, useHallBooking
apps/web/src/lib/              apiFetch, i18n, session, seats, time
packages/contracts        Shared HTTP types
scripts/                  run-with-env.js
```

## Conventions (align with Mohamed’s TS apps)

1. **MVC on the API** — controllers → services → repositories. Controllers never run SQL; repositories never throw HTTP/business `ApiError` for rule checks (service does); services never format HTTP responses.
2. **Shared contracts first** — change `packages/contracts` before API/web consumers.
3. **Env profiles** — `npm run dev:*` / `build:*` / `start:*` via `scripts/run-with-env.js` (never overrides Docker/Render env).
4. **Verify gate** — `npm run verify` builds contracts + api + web.
5. **Arabic-first UI** — default `ar`, `html` lang/dir sync; email as `X-User-Id` (≤ 50).
6. **Seat correctness** — pessimistic `FOR UPDATE` (DESIGN.md); DB is source of truth.
7. **Live seat map** — Socket.IO + Redis pub/sub (`seats:changed`); poll is a slow fallback when the socket is up.

## Scripts (root)

| Command | Purpose |
| --- | --- |
| `npm run verify` | Build contracts + api + web |
| `npm run build` / `build:dev` / `build:local` / `build:prod` | Workspace builds (± env profile) |
| `npm run dev:api` / `dev:web` | Local Nest watch / Next dev (development profile) |
| `npm run test` / `load` | Integration + load against a running API |

## Request path (API)

```
HTTP → UserIdMiddleware → BookingController
  → BookingService (rules + queues)
    → BookingRepository (SQL via DatabaseService / transactions)
```

## Safety

- Never commit `DATABASE_URL` passwords or Neon/Render secrets.
- Free Render workers are paid — cloud start runs workers inside the API process (`apps/api/scripts/start-cloud.sh`).
