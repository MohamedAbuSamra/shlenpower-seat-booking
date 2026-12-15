# Shlenpower Group — Event Seat Booking

Full-stack seat booking service (NestJS, PostgreSQL, Redis, BullMQ workers, Next.js).

## Quick start

```bash
docker compose up --build
```

- API (load-balanced): http://localhost:8080  
- Web UI: http://localhost:3000  
- Health: http://localhost:8080/health  

Migrations and seed run automatically before API and workers start. Seed creates **Summer Concert** (20 June 2027, 20:00 `Asia/Amman`) with 500 seats.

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