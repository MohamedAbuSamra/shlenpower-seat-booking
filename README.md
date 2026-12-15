# Shlenpower Group — Event Seat Booking

Full-stack seat booking service (NestJS, PostgreSQL, Redis, BullMQ workers, Next.js).

HTTP shapes shared by the API and the web app live in `packages/contracts` (`@shlenpower/contracts`): events, seats, holds, bookings, waitlist entries, and error codes.

Agent / env runbooks: [AGENTS.md](AGENTS.md) · [ENV.md](ENV.md) · design notes: [DESIGN.md](DESIGN.md).

## Quick start

```bash
docker compose up --build
```

### Local without Compose (env profiles)

```bash
cp .env.example .env.development   # edit DATABASE_URL / REDIS_URL / NEXT_PUBLIC_API_URL
npm install
npm run dev:api                    # Nest watch (development profile)
npm run dev:web                    # Next dev (development profile)
npm run verify                     # contracts + api + web build gate
```

`scripts/run-with-env.js` loads `.env.development` / `.env.local` / `.env` but never overrides variables already set (Docker, Render, and CI stay authoritative).

- API (load-balanced): http://localhost:8080  
- Web UI: http://localhost:3000  
- Health: http://localhost:8080/health  

Migrations and seed run automatically before API and workers start. Seed creates **Summer Concert** (20 June 2027, 20:00 `Asia/Amman`) with 500 seats.

## Free cloud demo (Render + Neon)

Docker is still the review setup above (two API instances, two workers). This path is a public demo on free tiers only.

1. Create a free Postgres database at [Neon](https://neon.tech). Copy the connection string. Prefer the **pooled** string, and keep `sslmode=require`.
2. Open the Render blueprint: [Deploy shlenpower-seat-booking](https://render.com/deploy?repo=https://github.com/MohamedAbuSamra/shlenpower-seat-booking).
3. When Render asks for `DATABASE_URL`, paste the Neon string. Do not commit it.
4. Render creates a free Key Value instance for Redis and two free web services. Confirm every plan says **Free** before you accept.

- Web: https://shlenpower-seat-booking-web.onrender.com
- API: https://shlenpower-seat-booking-api.onrender.com

Free web services sleep after 15 minutes and take about a minute to wake. A separate Render background worker is paid, so the free API service runs **two** in-process worker processes after migrate/seed (`scripts/start-cloud.sh`). Neon and the free Redis (Render Key Value) instance can cold-start or drop in-memory queue data on restart. Everything on this path stays on **free** Neon and Render plans.

## Tests and load

With services running:

```bash
cd apps/api && npm install
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/booking \
REDIS_URL=redis://localhost:6379 \
API_BASE_URL=http://localhost:8080 \
npm test
```

```bash
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/booking \
API_BASE_URL=http://localhost:8080 \
npm run load
```

## Live updates (web)

The UI **polls** `GET /events/current`, `/seats`, and `/me` every **1.5 seconds** so seat state refreshes within the 2-second requirement without full page reloads.

## Assumptions

- `GET /events/current` returns the single seeded event (no multi-event catalogue).
- Waitlist offers skip users who already have an active hold; the next eligible entry is considered.
- Rate limiting uses a Redis counter per user per 60-second window (shared across API instances).
- Hold expiry uses `NOW() + interval '10 minutes'` in PostgreSQL (R4).
- BullMQ `jobId` for expiry (`expire-{holdId}`) ensures one scheduled expiry job per hold (R10).

## Skipped / simplified

- No SSE/WebSockets (polling only; documented above).
- No admin UI for monitoring queues.
- Load test uses a simplified concurrent fan-out (still validates DB invariants).

## Next with more time

- SSE or WebSocket push for seat map deltas only.
- Stronger T3 crash simulation via transactional outbox.
- OpenTelemetry metrics on hold success rate, expiry lag, waitlist depth.
- E2E Playwright tests for the web UI.

## Where the AI was wrong

1. **First web page draft** imported `pg` in the browser and invented non-existent endpoints (`/seed-event-id`). Fixed by adding `GET /events/current` and simplifying the client.
2. **Waitlist `pickAdjacentSeats`** initially used the wrong section when building seat ids from row groups. Fixed by keying rows with `section-row`.
3. **T3 test** first used a client `ROLLBACK` around `processWaitlistOffers`, which cannot undo the service’s own committed transaction. Replaced with an idempotent double-processing assertion.

## AI session

Include your Cursor chat export link here when submitting.