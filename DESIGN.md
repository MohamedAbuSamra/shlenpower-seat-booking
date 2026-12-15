# Design notes

## Preventing double booking (R1)

**Approach:** pessimistic row locks inside a single PostgreSQL transaction.

1. `SELECT … FROM seats WHERE seat_id = ANY($1) FOR UPDATE`
2. Verify every seat has `active_hold_id` and `active_booking_id` NULL.
3. Insert `holds` + `hold_seats`, then `UPDATE seats SET active_hold_id = …` with a conditional `WHERE` so a concurrent writer cannot claim the same row.

Confirm uses the same pattern: `UPDATE holds … WHERE status = 'active' AND expires_at > NOW()` returns at most one winner; then seats move from hold to booking in the same transaction.

**Why this over Redis locks alone:** Redis can coordinate, but PostgreSQL is the source of truth for seat ownership. `FOR UPDATE` plus conditional updates gives serializable seat claims without a separate distributed lock TTL story.

## Scale: 50k seats, 200k concurrent users

**Breaks first:** hot rows on popular sections, connection pool exhaustion, and synchronous seat-map reads (500+ rows per user).

**Mitigations:**

- Shard holds by section; cache read-only seat maps in Redis with version stamps.
- Partition `seats` by `event_id` + `section`.
- Queue hold attempts per section with back-pressure instead of unbounded API threads.
- CDN/static seat layout; API returns only deltas (held/booked bitmap).

## Production monitoring

- Hold success vs `SEAT_UNAVAILABLE` rate (by section).
- p95/p99 latency on `POST /holds`.
- Active holds gauge; expiry job backlog and processing lag vs `expires_at`.
- Rate-limit 429 rate per user/IP.
- Double-booking detector: scheduled query for `seat_id` with >1 active booking.
- Redis/BullMQ queue depth and failed jobs.

## Rejected approach: optimistic locking only

**Considered:** version column on `seats`, retry on conflict.

**Rejected:** under flash-sale load, retry storms amplify traffic and still require careful bound on retries. Pessimistic `FOR UPDATE` on a small set of rows (≤6 seats per request) is simpler and predictable for this workload.

## Early mistakes (fixed)

1. First web draft imported `pg` in the browser and invented non-existent endpoints. Fixed with `GET /events/current` and a thin client.
2. Waitlist `pickAdjacentSeats` keyed rows incorrectly; now uses `section-row`.
3. T3 test first tried a client `ROLLBACK` around `processWaitlistOffers`; replaced with an idempotent double-processing assertion.