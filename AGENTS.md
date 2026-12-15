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
apps/api/                 Nest API + migrate/seed/load + embedded worker entry
apps/web/src/app/         Next routes (page + layout + globals)
apps/web/src/components/  WelcomeGate, SeatMap, BookingSidebar, SelectionDock, …
apps/web/src/lib/         apiFetch, i18n, seat grouping, time helpers
apps/worker/              Worker packaging (same API worker bundle)
packages/contracts        Shared TS types compiled before api/web builds
scripts/                  run-with-env.js, cloud start helpers
```

## Conventions (align with Mohamed’s TS apps)

1. **Shared contracts first** — change `packages/contracts` before API/web consumers; rebuild contracts in workspace `build` scripts.
2. **Env profiles** — use `npm run dev:*` / `build:*` / `start:*` which go through `scripts/run-with-env.js`. Docker/Render inject env directly and are never overridden by the runner.
3. **Verify gate** — `npm run verify` builds contracts + api + web before claiming done.
4. **Arabic-first UI** — default locale `ar`, `html lang/dir` synced on locale change; email gate identity (`X-User-Id` ≤ 50). Fonts via `next/font`: EN Bricolage + Plus Jakarta; AR Noto Kufi + IBM Plex Sans Arabic (Pulse/Daqayeq use Tajawal/Cairo — same job, already polished here).
5. **Seat correctness** — pessimistic `FOR UPDATE` + conditional updates (see DESIGN.md). Prefer DB as source of truth over Redis locks alone.
6. **Live seat map** — web polls every 1.5s (no SSE yet).

## Scripts (root)

| Command | Purpose |
| --- | --- |
| `npm run verify` | Build contracts + api + web |
| `npm run build` / `build:dev` / `build:local` / `build:prod` | Workspace builds (± env profile) |
| `npm run dev:api` / `dev:web` | Local Nest watch / Next dev (development profile) |
| `npm run test` / `load` | Integration + load against a running API |

## Request path (API)

```
HTTP → Nest middleware (X-User-Id) → controller → BookingService → pg pool / Redis / BullMQ
```

Controllers stay thin; booking invariants live in `booking.service.ts`.

## Safety

- Never commit `DATABASE_URL` passwords or Neon/Render secrets.
- Free Render workers are paid — cloud start runs workers inside the API process (`apps/api/scripts/start-cloud.sh`).
