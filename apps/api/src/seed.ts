import { getPool, closePool } from './db/pool';

const SECTIONS = ['A', 'B', 'C', 'D', 'E'] as const;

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
      ['Summer Concert', '2027-06-20T17:00:00.000Z', 'Asia/Amman'],
    );
    const eventId = eventRes.rows[0].id;
    for (const section of SECTIONS) {
      for (let row = 1; row <= 10; row++) {
        for (let num = 1; num <= 10; num++) {
          const seatId = `${section}-${row}-${num}`;
          await client.query(
            `INSERT INTO seats (seat_id, event_id, section, row_num, seat_number)
             VALUES ($1, $2, $3, $4, $5)`,
            [seatId, eventId, section, row, num],
          );
        }
      }
    }
    await client.query('COMMIT');
    console.log(`Seeded event ${eventId} with 500 seats`);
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