import { env } from './config/env';
import { getPool, closePool } from './db/pool';

async function main(): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    const existing = await client.query('SELECT id FROM events LIMIT 1');
    if (existing.rows.length > 0) {
      console.log('Event already seeded');
      return;
    }
    await client.query('BEGIN');
    const eventRes = await client.query<{ id: string }>(
      `INSERT INTO events (name, starts_at, timezone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [env.seedEventName, env.seedEventStartsAt, env.seedEventTimezone],
    );
    const eventId = eventRes.rows[0].id;
    let seatCount = 0;
    for (const section of env.seatSections) {
      for (let row = 1; row <= env.seatRows; row++) {
        for (let num = 1; num <= env.seatNumbers; num++) {
          const seatId = `${section}-${row}-${num}`;
          await client.query(
            `INSERT INTO seats (seat_id, event_id, section, row_num, seat_number)
             VALUES ($1, $2, $3, $4, $5)`,
            [seatId, eventId, section, row, num],
          );
          seatCount += 1;
        }
      }
    }
    await client.query('COMMIT');
    console.log(`Seeded event ${eventId} with ${seatCount} seats`);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
    await closePool();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
