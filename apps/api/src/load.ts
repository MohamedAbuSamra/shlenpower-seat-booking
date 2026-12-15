import { getPool, closePool } from './db/pool';

const API = process.env.API_BASE_URL ?? 'http://localhost:8080';
const USERS = 1000;

async function api(userId: string, path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-User-Id': userId,
      ...(init?.headers as Record<string, string>),
    },
  });
}

function randomSeats(allFree: string[], count: number): string[] {
  const shuffled = [...allFree].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

async function main(): Promise<void> {
  const start = Date.now();
  const pool = getPool();
  const eventRes = await pool.query('SELECT id FROM events LIMIT 1');
  const eventId = eventRes.rows[0].id as string;

  const seatsRes = await pool.query(
    `SELECT seat_id FROM seats WHERE event_id = $1 AND active_hold_id IS NULL AND active_booking_id IS NULL`,
    [eventId],
  );
  let freeSeats = seatsRes.rows.map((r) => r.seat_id as string);

  const errors: Record<string, number> = {};
  const timings: number[] = [];
  let failed = 0;

  const tasks = Array.from({ length: USERS }, (_, i) => async () => {
    const userId = `load-user-${i}`;
    const holdCount = 1 + Math.floor(Math.random() * 4);
    if (freeSeats.length < holdCount) {
      return;
    }
    const picked = randomSeats(freeSeats, holdCount);
    const t0 = Date.now();
    let res: Response;
    try {
      res = await api(userId, `/events/${eventId}/holds`, {
        method: 'POST',
        body: JSON.stringify({ seatIds: picked }),
      });
    } catch {
      failed++;
      errors.NETWORK = (errors.NETWORK ?? 0) + 1;
      return;
    }
    timings.push(Date.now() - t0);
    if (res.status === 201) {
      const body = (await res.json()) as { holdId: string };
      const confirmRes = await api(userId, `/holds/${body.holdId}/confirm`, {
        method: 'POST',
        body: '{}',
      });
      if (!confirmRes.ok) {
        const err = await confirmRes.json();
        const code = (err as { error?: { code?: string } }).error?.code ?? 'CONFIRM_FAIL';
        errors[code] = (errors[code] ?? 0) + 1;
      }
    } else {
      failed++;
      try {
        const err = await res.json();
        const code = (err as { error?: { code?: string } }).error?.code ?? String(res.status);
        errors[code] = (errors[code] ?? 0) + 1;
      } catch {
        errors[String(res.status)] = (errors[String(res.status)] ?? 0) + 1;
      }
    }
  });

  await Promise.all(tasks.map((t) => t()));

  const bookedRes = await pool.query(
    `SELECT COUNT(*)::int AS c FROM seats WHERE event_id = $1 AND active_booking_id IS NOT NULL`,
    [eventId],
  );
  const doubleBook = await pool.query<{ seat_id: string; c: number }>(
    `SELECT seat_id, COUNT(*)::int AS c FROM booking_seats GROUP BY seat_id HAVING COUNT(*) > 1`,
  );

  timings.sort((a, b) => a - b);
  const p95 = timings[Math.floor(timings.length * 0.95)] ?? 0;

  console.log('--- Load test results ---');
  console.log('seats booked:', bookedRes.rows[0].c);
  console.log('double bookings found:', doubleBook.rows.length);
  console.log('failed requests:', failed);
  console.log('errors by code:', errors);
  console.log('p95 response time (ms):', p95);
  console.log('total run time (ms):', Date.now() - start);

  await closePool();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});