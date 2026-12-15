import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import type { WaitlistStatus } from '@shlenpower/contracts';
import { env } from '../config/env';
import { DatabaseService, type Queryable } from '../db/database.service';

export type EventRow = {
  id: string;
  name: string;
  starts_at: Date;
  timezone: string;
};

export type SeatListRow = {
  seat_id: string;
  section: string;
  row_num: number;
  seat_number: number;
  active_hold_id: string | null;
  active_booking_id: string | null;
  hold_user: string | null;
};

export type SeatLockRow = {
  seat_id: string;
  active_hold_id: string | null;
  active_booking_id: string | null;
};

export type HoldMeRow = {
  id: string;
  expires_at: Date;
  from_waitlist: boolean;
  seat_ids: string[];
};

export type BookingMeRow = {
  booking_id: string;
  seat_ids: string[];
};

export type WaitlistMeRow = {
  entry_id: string;
  section: string;
  count: number;
  status: WaitlistStatus;
  position: number;
};

export type WaitlistQueueRow = {
  id: string;
  user_id: string;
  seat_count: number;
};

@Injectable()
export class BookingRepository {
  constructor(private readonly db: DatabaseService) {}

  private q(client?: Queryable): Queryable {
    return client ?? this.db.pool;
  }

  async findCurrentEventId(): Promise<string | null> {
    const { rows } = await this.db.pool.query<{ id: string }>(
      'SELECT id FROM events ORDER BY starts_at LIMIT 1',
    );
    return rows[0]?.id ?? null;
  }

  async findEventById(eventId: string): Promise<EventRow | null> {
    const { rows } = await this.db.pool.query<EventRow>(
      'SELECT id, name, starts_at, timezone FROM events WHERE id = $1',
      [eventId],
    );
    return rows[0] ?? null;
  }

  async listSections(eventId: string): Promise<string[]> {
    const { rows } = await this.db.pool.query<{ section: string }>(
      'SELECT DISTINCT section FROM seats WHERE event_id = $1 ORDER BY section',
      [eventId],
    );
    return rows.map((r) => r.section);
  }

  async listSeatRows(eventId: string): Promise<SeatListRow[]> {
    const { rows } = await this.db.pool.query<SeatListRow>(
      `SELECT s.seat_id, s.section, s.row_num, s.seat_number, s.active_hold_id, s.active_booking_id,
              h.user_id AS hold_user
       FROM seats s
       LEFT JOIN holds h ON h.id = s.active_hold_id
       WHERE s.event_id = $1
       ORDER BY s.section, s.row_num, s.seat_number`,
      [eventId],
    );
    return rows;
  }

  async lockActiveUserHold(
    client: PoolClient,
    eventId: string,
    userId: string,
  ): Promise<string | null> {
    const { rows } = await client.query<{ id: string }>(
      `SELECT id FROM holds WHERE event_id = $1 AND user_id = $2 AND status = 'active' FOR UPDATE`,
      [eventId, userId],
    );
    return rows[0]?.id ?? null;
  }

  async lockSeatsForHold(
    client: PoolClient,
    eventId: string,
    seatIds: string[],
  ): Promise<SeatLockRow[]> {
    const { rows } = await client.query<SeatLockRow>(
      `SELECT seat_id, active_hold_id, active_booking_id
       FROM seats WHERE event_id = $1 AND seat_id = ANY($2::text[])
       ORDER BY seat_id FOR UPDATE`,
      [eventId, seatIds],
    );
    return rows;
  }

  async nextHoldExpiry(client: PoolClient): Promise<Date> {
    const minutes = Math.max(1, Math.floor(env.holdDurationMinutes));
    const { rows } = await client.query<{ expires_at: Date }>(
      `SELECT NOW() + make_interval(mins => $1) AS expires_at`,
      [minutes],
    );
    return rows[0].expires_at;
  }

  async insertHold(
    client: PoolClient,
    holdId: string,
    eventId: string,
    userId: string,
    expiresAt: Date,
    fromWaitlist: boolean,
  ): Promise<void> {
    await client.query(
      `INSERT INTO holds (id, event_id, user_id, status, expires_at, from_waitlist)
       VALUES ($1, $2, $3, 'active', $4, $5)`,
      [holdId, eventId, userId, expiresAt, fromWaitlist],
    );
  }

  async insertHoldSeat(client: PoolClient, holdId: string, seatId: string): Promise<void> {
    await client.query(`INSERT INTO hold_seats (hold_id, seat_id) VALUES ($1, $2)`, [
      holdId,
      seatId,
    ]);
  }

  async claimSeatForHold(
    client: PoolClient,
    holdId: string,
    seatId: string,
  ): Promise<boolean> {
    const { rows } = await client.query(
      `UPDATE seats SET active_hold_id = $1
       WHERE seat_id = $2 AND active_hold_id IS NULL AND active_booking_id IS NULL
       RETURNING seat_id`,
      [holdId, seatId],
    );
    return rows.length > 0;
  }

  async confirmActiveHold(
    client: PoolClient,
    holdId: string,
    userId: string,
  ): Promise<{ id: string; event_id: string } | null> {
    const { rows } = await client.query<{ id: string; event_id: string }>(
      `UPDATE holds SET status = 'confirmed'
       WHERE id = $1 AND user_id = $2 AND status = 'active' AND expires_at > NOW()
       RETURNING id, event_id`,
      [holdId, userId],
    );
    return rows[0] ?? null;
  }

  async findHoldMeta(
    client: Queryable,
    holdId: string,
  ): Promise<{ status: string; expires_at: Date; user_id: string } | null> {
    const { rows } = await client.query<{ status: string; expires_at: Date; user_id: string }>(
      `SELECT status, expires_at, user_id FROM holds WHERE id = $1`,
      [holdId],
    );
    return rows[0] ?? null;
  }

  async insertBooking(
    client: PoolClient,
    bookingId: string,
    eventId: string,
    userId: string,
    holdId: string,
  ): Promise<void> {
    await client.query(
      `INSERT INTO bookings (id, event_id, user_id, hold_id) VALUES ($1, $2, $3, $4)`,
      [bookingId, eventId, userId, holdId],
    );
  }

  async listHoldSeatIds(client: PoolClient, holdId: string): Promise<string[]> {
    const { rows } = await client.query<{ seat_id: string }>(
      `SELECT seat_id FROM hold_seats WHERE hold_id = $1`,
      [holdId],
    );
    return rows.map((r) => r.seat_id);
  }

  async insertBookingSeat(
    client: PoolClient,
    bookingId: string,
    seatId: string,
  ): Promise<void> {
    await client.query(`INSERT INTO booking_seats (booking_id, seat_id) VALUES ($1, $2)`, [
      bookingId,
      seatId,
    ]);
  }

  async moveSeatHoldToBooking(
    client: PoolClient,
    bookingId: string,
    seatId: string,
    holdId: string,
  ): Promise<void> {
    await client.query(
      `UPDATE seats SET active_hold_id = NULL, active_booking_id = $1
       WHERE seat_id = $2 AND active_hold_id = $3`,
      [bookingId, seatId, holdId],
    );
  }

  async releaseHoldAsUser(
    client: PoolClient,
    holdId: string,
    userId: string,
    terminalStatus: 'expired' | 'cancelled',
  ): Promise<{ id: string; event_id: string } | null> {
    const { rows } = await client.query<{ id: string; event_id: string }>(
      `UPDATE holds SET status = $3
       WHERE id = $1 AND user_id = $2 AND status = 'active'
       RETURNING id, event_id`,
      [holdId, userId, terminalStatus],
    );
    return rows[0] ?? null;
  }

  async releaseHoldAsExpired(
    client: PoolClient,
    holdId: string,
  ): Promise<{ id: string; event_id: string } | null> {
    const { rows } = await client.query<{ id: string; event_id: string }>(
      `UPDATE holds SET status = 'expired'
       WHERE id = $1 AND status = 'active' AND expires_at <= NOW()
       RETURNING id, event_id`,
      [holdId],
    );
    return rows[0] ?? null;
  }

  async listHoldSeatsWithSection(
    client: PoolClient,
    holdId: string,
  ): Promise<{ seat_id: string; section: string }[]> {
    const { rows } = await client.query<{ seat_id: string; section: string }>(
      `SELECT hs.seat_id, s.section FROM hold_seats hs
       JOIN seats s ON s.seat_id = hs.seat_id
       WHERE hs.hold_id = $1`,
      [holdId],
    );
    return rows;
  }

  async clearSeatHold(client: PoolClient, seatId: string, holdId: string): Promise<void> {
    await client.query(
      `UPDATE seats SET active_hold_id = NULL WHERE seat_id = $1 AND active_hold_id = $2`,
      [seatId, holdId],
    );
  }

  async lockFreeSeatsInSection(
    client: PoolClient,
    eventId: string,
    section: string,
  ): Promise<string[]> {
    const { rows } = await client.query<{ seat_id: string }>(
      `SELECT seat_id FROM seats
       WHERE event_id = $1 AND section = $2
         AND active_hold_id IS NULL AND active_booking_id IS NULL
       ORDER BY seat_id FOR UPDATE`,
      [eventId, section],
    );
    return rows.map((r) => r.seat_id);
  }

  async lockWaitingEntries(
    client: PoolClient,
    eventId: string,
    section: string,
  ): Promise<WaitlistQueueRow[]> {
    const { rows } = await client.query<WaitlistQueueRow>(
      `SELECT id, user_id, seat_count FROM waitlist_entries
       WHERE event_id = $1 AND section = $2 AND status = 'waiting'
       ORDER BY position ASC FOR UPDATE`,
      [eventId, section],
    );
    return rows;
  }

  async userHasActiveHold(
    client: PoolClient,
    eventId: string,
    userId: string,
  ): Promise<boolean> {
    const { rows } = await client.query(
      `SELECT id FROM holds WHERE event_id = $1 AND user_id = $2 AND status = 'active' LIMIT 1`,
      [eventId, userId],
    );
    return rows.length > 0;
  }

  async markWaitlistOffered(
    client: PoolClient,
    entryId: string,
    holdId: string,
  ): Promise<void> {
    await client.query(
      `UPDATE waitlist_entries SET status = 'offered', offer_hold_id = $1 WHERE id = $2`,
      [holdId, entryId],
    );
  }

  async nextWaitlistPosition(eventId: string, section: string): Promise<number> {
    const { rows } = await this.db.pool.query<{ next_pos: number }>(
      `SELECT COALESCE(MAX(position), 0) + 1 AS next_pos FROM waitlist_entries
       WHERE event_id = $1 AND section = $2 AND status = 'waiting'`,
      [eventId, section],
    );
    return Number(rows[0].next_pos);
  }

  async insertWaitlistEntry(
    id: string,
    eventId: string,
    userId: string,
    section: string,
    count: number,
    position: number,
  ): Promise<void> {
    await this.db.pool.query(
      `INSERT INTO waitlist_entries (id, event_id, user_id, section, seat_count, status, position)
       VALUES ($1, $2, $3, $4, $5, 'waiting', $6)`,
      [id, eventId, userId, section, count, position],
    );
  }

  async cancelWaitlistEntry(entryId: string, userId: string): Promise<number> {
    const res = await this.db.pool.query(
      `UPDATE waitlist_entries SET status = 'cancelled'
       WHERE id = $1 AND user_id = $2 AND status IN ('waiting', 'offered')`,
      [entryId, userId],
    );
    return res.rowCount ?? 0;
  }

  async findActiveHoldForUser(userId: string): Promise<HoldMeRow | null> {
    const { rows } = await this.db.pool.query<HoldMeRow>(
      `SELECT h.id, h.expires_at, h.from_waitlist,
              ARRAY(SELECT seat_id FROM hold_seats WHERE hold_id = h.id ORDER BY seat_id) AS seat_ids
       FROM holds h
       WHERE h.user_id = $1 AND h.status = 'active' AND h.expires_at > NOW()
       LIMIT 1`,
      [userId],
    );
    return rows[0] ?? null;
  }

  async listBookingsForUser(userId: string): Promise<BookingMeRow[]> {
    const { rows } = await this.db.pool.query<BookingMeRow>(
      `SELECT b.id AS booking_id,
              ARRAY(SELECT seat_id FROM booking_seats WHERE booking_id = b.id ORDER BY seat_id) AS seat_ids
       FROM bookings b WHERE b.user_id = $1 ORDER BY b.created_at DESC`,
      [userId],
    );
    return rows;
  }

  async listWaitlistForUser(userId: string): Promise<WaitlistMeRow[]> {
    const { rows } = await this.db.pool.query<WaitlistMeRow>(
      `SELECT id AS entry_id, section, seat_count AS count, status, position
       FROM waitlist_entries
       WHERE user_id = $1 AND status IN ('waiting', 'offered')
       ORDER BY section, position`,
      [userId],
    );
    return rows;
  }

  isUniqueViolation(error: unknown): boolean {
    return Boolean(
      error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === '23505',
    );
  }
}
