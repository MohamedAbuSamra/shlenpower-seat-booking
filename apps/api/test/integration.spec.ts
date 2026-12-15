import { getPool, closePool } from '../src/db/pool';
import { BookingService } from '../src/services/booking.service';
import { api, getEventId } from './helpers';

jest.setTimeout(120000);

describe('Integration tests (T1–T5)', () => {
  let eventId: string;

  beforeAll(async () => {
    eventId = await getEventId();
  });

  afterAll(async () => {
    await closePool();
  });

  async function resetSeat(seatId: string): Promise<void> {
    const pool = getPool();
    await pool.query(
      `UPDATE seats SET active_hold_id = NULL, active_booking_id = NULL WHERE seat_id = $1`,
      [seatId],
    );
    await pool.query(`DELETE FROM hold_seats WHERE seat_id = $1`, [seatId]);
    await pool.query(`DELETE FROM booking_seats WHERE seat_id = $1`, [seatId]);
    await pool.query(
      `DELETE FROM holds WHERE event_id = $1 AND id IN (
         SELECT active_hold_id FROM seats WHERE seat_id = $1 AND active_hold_id IS NOT NULL
       )`,
      [eventId],
    );
  }

  test('T1: 200 users, one seat — exactly one 201', async () => {
    const seatId = 'A-1-1';
    await resetSeat(seatId);
    const requests = Array.from({ length: 200 }, (_, i) =>
      api(`/events/${eventId}/holds`, {
        method: 'POST',
        userId: `t1-user-${i}`,
        body: JSON.stringify({ seatIds: [seatId] }),
      }),
    );
    const results = await Promise.all(requests);
    const created = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);
    expect(created.length).toBe(1);
    expect(conflicts.length).toBe(199);
  });

  test('T2: confirm vs expiry race — 50 iterations, consistent outcome', async () => {
    const pool = getPool();
    for (let run = 0; run < 50; run++) {
      const userId = `t2-user-${run}`;
      const seatId = 'A-2-1';
      await resetSeat(seatId);
      const holdRes = await api(`/events/${eventId}/holds`, {
        method: 'POST',
        userId,
        body: JSON.stringify({ seatIds: [seatId] }),
      });
      expect(holdRes.status).toBe(201);
      const holdId = (holdRes.body as { holdId: string }).holdId;
      await pool.query(`UPDATE holds SET expires_at = NOW() WHERE id = $1`, [holdId]);
      const { BookingModule } = await import('../src/modules/booking.module');
      const { NestFactory } = await import('@nestjs/core');
      const ctx = await NestFactory.createApplicationContext(BookingModule, { logger: false });
      const booking = ctx.get(BookingService);
      const [confirmResult, expired] = await Promise.all([
        api(`/holds/${holdId}/confirm`, { method: 'POST', userId, body: '{}' }),
        booking.expireHold(holdId),
      ]);
      const seat = await pool.query(
        `SELECT active_booking_id, active_hold_id FROM seats WHERE seat_id = $1`,
        [seatId],
      );
      const holdRow = await pool.query(`SELECT status FROM holds WHERE id = $1`, [holdId]);
      const booked = Boolean(seat.rows[0].active_booking_id);
      const released = !seat.rows[0].active_hold_id && !seat.rows[0].active_booking_id;
      if (confirmResult.status === 200) {
        expect(holdRow.rows[0].status).toBe('confirmed');
        expect(booked).toBe(true);
        expect(expired).toBe(false);
      } else {
        expect([409]).toContain(confirmResult.status);
        expect(holdRow.rows[0].status).toBe('expired');
        expect(released).toBe(true);
      }
      await ctx.close();
    }
  });

  test('T3: waitlist offer retried after crash — no double offers', async () => {
    const pool = getPool();
    const section = 'C';
    const seats = ['C-5-1', 'C-5-2'];
    for (const s of seats) {
      await resetSeat(s);
    }
    await pool.query(
      `DELETE FROM waitlist_entries WHERE event_id = $1 AND section = $2`,
      [eventId, section],
    );
    await api(`/events/${eventId}/waitlist`, {
      method: 'POST',
      userId: 't3-w1',
      body: JSON.stringify({ section, count: 1 }),
    });
    await api(`/events/${eventId}/waitlist`, {
      method: 'POST',
      userId: 't3-w2',
      body: JSON.stringify({ section, count: 1 }),
    });
    const { NestFactory } = await import('@nestjs/core');
    const { BookingModule } = await import('../src/modules/booking.module');
    const ctx = await NestFactory.createApplicationContext(BookingModule, { logger: false });
    const booking = ctx.get(BookingService);
    await booking.processWaitlistOffers(eventId, section, seats);
    await booking.processWaitlistOffers(eventId, section, seats);
    const offers = await pool.query(
      `SELECT id, user_id, offer_hold_id FROM waitlist_entries
       WHERE event_id = $1 AND section = $2 AND status = 'offered'`,
      [eventId, section],
    );
    const holdIds = offers.rows.map((r) => r.offer_hold_id).filter(Boolean);
    expect(new Set(holdIds).size).toBe(holdIds.length);
    for (const seatId of seats) {
      const row = await pool.query(`SELECT active_hold_id FROM seats WHERE seat_id = $1`, [
        seatId,
      ]);
      const hid = row.rows[0].active_hold_id;
      if (hid) {
        expect(holdIds.filter((x) => x === hid).length).toBe(1);
      }
    }
    await ctx.close();
  });

  test('T4: rate limit 10 holds per minute per user', async () => {
    const userId = `t4-user-${Date.now()}`;
    const outcomes: number[] = [];
    for (let i = 0; i < 15; i++) {
      const seat = `D-${Math.floor(i / 10) + 1}-${(i % 10) + 1}`;
      const res = await api(`/events/${eventId}/holds`, {
        method: 'POST',
        userId,
        body: JSON.stringify({ seatIds: [seat] }),
      });
      outcomes.push(res.status);
      if (res.status === 201) {
        const holdId = (res.body as { holdId: string }).holdId;
        await api(`/holds/${holdId}`, { method: 'DELETE', userId });
      }
    }
    const accepted = outcomes.filter((s) => s === 201).length;
    const limited = outcomes.filter((s) => s === 429).length;
    expect(accepted).toBeLessThanOrEqual(10);
    expect(limited).toBeGreaterThanOrEqual(5);
  });

  test('T5: idempotency — duplicate hold request returns same response', async () => {
    const userId = `t5-user-${Date.now()}`;
    const seatId = 'E-1-1';
    await resetSeat(seatId);
    const key = `idem-${Date.now()}`;
    const body = JSON.stringify({ seatIds: [seatId] });
    const r1 = await api(`/events/${eventId}/holds`, {
      method: 'POST',
      userId,
      idempotencyKey: key,
      body,
    });
    const r2 = await api(`/events/${eventId}/holds`, {
      method: 'POST',
      userId,
      idempotencyKey: key,
      body,
    });
    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    expect(r2.body).toEqual(r1.body);
    const pool = getPool();
    const holds = await pool.query(`SELECT COUNT(*)::int AS c FROM holds WHERE user_id = $1`, [
      userId,
    ]);
    expect(holds.rows[0].c).toBe(1);
  });
});