# Shlenpower — Event Seat Booking

Hold seats for ten minutes, confirm the booking, or join a waitlist. Built as a NestJS API + Next.js UI monorepo with shared TypeScript contracts.

| | |
| --- | --- |
| Stack | NestJS 10 · PostgreSQL · Redis/BullMQ · Next.js 14 · `@shlenpower/contracts` |
| Locales | Arabic (default) + English, full RTL |
| Review path | `npm run compose:up` (loads gitignored `.env.development`) |
| Docs | [AGENTS.md](AGENTS.md) · [ENV.md](ENV.md) · [DESIGN.md](DESIGN.md) |

## Quick start (Docker)

```bash
cp .env.example .env.development          # set POSTGRES_PASSWORD + DATABASE_URL
cp apps/web/.env.example apps/web/.env.development
npm run compose:up                        # docker compose --env-file .env.development up --build
```

Secrets stay in gitignored `.env.development` — see [ENV.md](ENV.md).

| Service | URL |
| --- | --- |
| Web | http://localhost:3000 |
| API (nginx) | http://localhost:8080 |
| Health | http://localhost:8080/health |

Compose runs migrate + seed automatically. Seed event: **Summer Concert** — 20 June 2027, 20:00 `Asia/Amman`, 500 seats. Two API instances and two workers sit behind nginx.

## Local without Docker

```bash
cp .env.example .env.development   # set DATABASE_URL, REDIS_URL, NEXT_PUBLIC_API_URL
npm install
npm run dev:api                    # Nest watch
npm run dev:web                    # Next dev
npm run verify                     # contracts + api + web build
```

Env profiles (`development` / `local` / `production`) are documented in [ENV.md](ENV.md). The runner never overwrites variables already set by Docker, Render, or CI.

```bash
npm test                           # integration (API must be up)
npm run load                       # concurrent hold fan-out
```

## Layout

```
apps/api/            Nest API (MVC: controllers → services → repositories)
apps/web/            Next.js UI — atomic design + route-based pages
apps/worker/         Worker packaging (same API worker bundle)
packages/contracts/  Shared HTTP types and error codes
scripts/             Env runner + cloud start helpers
```

- **API:** `controllers/` → `services/` → `repositories/` (see [AGENTS.md](AGENTS.md))
- **Web routes:** `/` redirects → `/gate` (email entry) or `/hall` (seat map)
- **Web UI:** `atoms` → `molecules` → `organisms` → `templates` → route pages

## Behaviour (short)

Tunables (hold minutes, seat caps, poll interval, seed event, …) live in env — see [ENV.md](ENV.md).

- **Holds** — pessimistic `SELECT … FOR UPDATE` in Postgres; seat cap + expiry from env (BullMQ).
- **Confirm / cancel** — same transactional ownership rules (see [DESIGN.md](DESIGN.md)).
- **Waitlist** — offers free adjacent seats in the requested section when holds expire.
- **Identity** — `X-User-Id` is the user’s email (length capped by `USER_ID_MAX`).
- **Live map** — Socket.IO (`seats:changed`) via Redis pub/sub so every open hall refreshes on hold / confirm / cancel / expire; light poll remains as fallback.
- **Rate limit** — Redis counter per user (`HOLD_RATE_LIMIT` / `HOLD_RATE_WINDOW_SECONDS`).

## Cloud demo (free)

1. Create a free Neon Postgres DB (pooled URL, `sslmode=require`).
2. Deploy the [Render blueprint](https://render.com/deploy?repo=https://github.com/MohamedAbuSamra/shlenpower-seat-booking); paste `DATABASE_URL` when asked.
3. Confirm every plan is **Free** before accepting.

Live (Blueprint may suffix names):

- Web: https://shlenpower-seat-booking-web-wtog.onrender.com
- API: https://shlenpower-seat-booking-api-wtog.onrender.com

Free web services sleep after ~15 minutes. Paid Render workers are not used — the API process starts two in-process workers (`apps/api/scripts/start-cloud.sh`).

## Assumptions & limits

- Single seeded event (`GET /events/current`).
- Waitlist skips users who already have an active hold.
- No SSE/admin queue UI; load test is a simplified concurrent fan-out.

## Submit notes

Put your Cursor chat export link here when handing in the assignment.
