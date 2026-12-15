# Shlenpower — Event Seat Booking

Hold seats for ten minutes, confirm the booking, or join a waitlist. NestJS API + Next.js UI monorepo with shared TypeScript contracts.

| | |
| --- | --- |
| Stack | NestJS 10 · PostgreSQL · Redis/BullMQ · Socket.IO · Next.js 14 · `@shlenpower/contracts` |
| Locales | Arabic (default) + English, full RTL |
| UI | Quiet white/black hall · one section per view · live seat sync |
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

Compose runs migrate + seed automatically. Seed event: **Summer Concert** — 20 June 2027, 20:00 `Asia/Amman`, 500 seats (sections A–E). Two API instances and two workers sit behind nginx (WebSocket upgrade headers for Socket.IO).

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
packages/contracts/  Shared HTTP types, error codes, seats:changed event
scripts/             Env runner + cloud start helpers
nginx/               Reverse proxy (API + Socket.IO upgrade)
```

- **API:** `controllers/` → `services/` → `repositories/` · realtime under `realtime/` (see [AGENTS.md](AGENTS.md))
- **Web routes:** `/` → `/gate` (email) or `/hall` (seat map)
- **Web UI:** `atoms` → `molecules` → `organisms` → `templates` → route pages

### Hall UI (current)

- **Gate** — email entry; language control pinned to the inline-end corner (quiet chrome).
- **Hall** — event header, Back + language as secondary actions; one hall/section on screen with A–E slider and under-map cue to pick seats.
- **Stats** — event totals plus per-section counts (available / held / booked / mine).
- **Selection** — dock for up to 6 seats; max reached shows an on-seat tip (no red banner).
- **Sidebar** — while held: countdown + confirm / cancel; otherwise waitlist for the **visible** section (slider keeps waitlist in sync).
- **Theme** — white/black, Maeda-simple hierarchy; Arabic-first RTL.

## Behaviour (short)

Tunables (hold minutes, seat caps, poll interval, seed event, …) live in env — see [ENV.md](ENV.md).

- **Holds** — pessimistic `SELECT … FOR UPDATE` in Postgres; seat cap + expiry from env (BullMQ).
- **Confirm / cancel** — same transactional ownership rules (see [DESIGN.md](DESIGN.md)).
- **Waitlist** — offers free adjacent seats in the requested section when holds expire; duplicate join surfaces as already-on-waitlist status UI.
- **Identity** — `X-User-Id` is the user’s email (length capped by `USER_ID_MAX`). Health and Socket.IO handshake paths skip that header requirement.
- **Live map** — Socket.IO `seats:changed` via Redis pub/sub so every open hall refreshes on hold / confirm / cancel / expire. Light HTTP poll remains as fallback (slower while the socket is connected).
- **Rate limit** — Redis counter per user (`HOLD_RATE_LIMIT` / `HOLD_RATE_WINDOW_SECONDS`).

## Cloud demo (free)

1. Create a free Neon Postgres DB (pooled URL, `sslmode=require`).
2. Deploy the [Render blueprint](https://render.com/deploy?repo=https://github.com/MohamedAbuSamra/shlenpower-seat-booking); paste `DATABASE_URL` when asked.
3. Confirm every plan is **Free** before accepting.

Live URLs (Blueprint may suffix names):

- Web: https://shlenpower-seat-booking-web-wtog.onrender.com
- API: https://shlenpower-seat-booking-api-wtog.onrender.com

### Which branch is live?

**Important:** the running Render services (`*-wtog`) deploy from branch **`cursor/seat-booking-live-ready-25e0`** (currently commit `67e2368`), **not** from `master`.

- Merging to `master` alone does **not** update the live demo until that live-ready branch is updated (or the services are retargeted in the Render dashboard).
- Do not retarget the Render branch unless the project owner asks.

Free web services sleep after ~15 minutes. Paid Render workers are not used — the API process starts two in-process workers (`apps/api/scripts/start-cloud.sh`).

## Assumptions & limits

- Single seeded event (`GET /events/current`).
- Waitlist skips users who already have an active hold.
- No admin queue UI; load test is a simplified concurrent fan-out.
- Favicon may 404 on the free web service (non-blocking).

## Submit notes

Put your Cursor chat export link here when handing in the assignment.
