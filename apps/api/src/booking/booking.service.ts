import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { v4 as uuidv4 } from 'uuid';
import type {
  Booking,
  EventInfo,
  Hold,
  Me,
  Seat,
  SeatStatus,
  WaitlistEntry,
  WaitlistStatus,
} from '@shlenpower/contracts';
import { ApiError } from '../common/api-error';
import { HOLD_EXPIRY_QUEUE, WAITLIST_OFFER_QUEUE } from '../queue/queue.constants';
import { getPool } from '../db/pool';
import { parseSeatId, validateSeatIds } from './seat-utils';

type HoldRow = {
  id: string;
  seat_ids: string[];
  expires_at: Date;
  from_waitlist: boolean;
};

@Injectable()
export class BookingService {
  constructor(
    @InjectQueue(HOLD_EXPIRY_QUEUE) private readonly expiryQueue: Queue,
    @InjectQueue(WAITLIST_OFFER_QUEUE) private readonly waitlistQueue: Queue,
  ) {}

  async getEvent(eventId: string): Promise<EventInfo> {
    const pool = getPool();
    const { rows } = await pool.query(
      'SELECT id, name, starts_at, timezone FROM events WHERE id = $1',
      [eventId],
    );
    if (rows.length === 0) {
      throw new ApiError('INVALID_REQUEST', 'Event not found', 404);
    }
      const event = rows[0];
    const sectionRows = await pool.query(
      'SELECT DISTINCT section FROM seats WHERE event_id = $1 ORDER BY section',
      [eventId],
    );
    return {
      id: event.id,
      name: event.name,
      startsAt: new Date(event.starts_at).toISOString(),
      timezone: event.timezone,
      sections: sectionRows.rows.map((r: { section: string }) => r.section),
    };
  }

  async listSeats(eventId: string, userId: string): Promise<Seat[]> {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT s.seat_id, s.section, s.row_num, s.seat_number, s.active_hold_id, s.active_booking_id, h.user_id AS hold_user
       FROM seats s
       LEFT JOIN holds h ON h.id = s.active_hold_id
       WHERE s.event_id = $1
       ORDER BY s.section, s.row_num, s.seat_number`,
      [eventId],
    );
    return rows.map((r) => {
      let status: SeatStatus = 'free';
      if (r.active_booking_id) {
        status = 'booked';
      } else if (r.active_hold_id) {
        status = r.hold_user === userId ? 'mine' : 'held';
      }
      return {
        seatId: String(r.seat_id),
        section: String(r.section),
        row: Number(r.row_num),
        number: Number(r.seat_number),
        status,
      };
    });
  }

  async createHold(
    eventId: string,
    userId: string,
    seatIds: string[],
    options?: { fromWaitlist?: boolean },
  ): Promise<Hold> {
    const validation = validateSeatIds(seatIds);
    if (validation) {
      throw new ApiError('INVALID_REQUEST', validation, 400);
    }
    const pool = getPool();
    const client = await pool.connect();
    const holdId = uuidv4();
    try {
      await client.query('BEGIN');
      const activeHold = await client.query(
        `SELECT id FROM holds WHERE event_id = $1 AND user_id = $2 AND status = 'active' FOR UPDATE`,
        [eventId, userId],
      );
      if (activeHold.rows.length > 0) {
        throw new ApiError('ACTIVE_HOLD_EXISTS', 'User already has an active hold', 409);
      }
      const seatRows = await client.query(
        `SELECT seat_id, active_hold_id, active_booking_id
         FROM seats WHERE event_id = $1 AND seat_id = ANY($2::text[])
         ORDER BY seat_id FOR UPDATE`,
        [eventId, seatIds],
      );
      if (seatRows.rows.length !== seatIds.length) {
        throw new ApiError('INVALID_REQUEST', 'Unknown seat id', 400);
      }
      const unavailable = seatRows.rows
        .filter((r) => r.active_hold_id || r.active_booking_id)
        .map((r) => r.seat_id as string);
      if (unavailable.length > 0) {
        throw new ApiError(
          'SEAT_UNAVAILABLE',
          `Seats ${unavailable.join(' and ')} are not free`,
          409,
          { unavailable },
        );
      }
      const expiresRes = await client.query<{ expires_at: Date }>(
        `SELECT NOW() + INTERVAL '10 minutes' AS expires_at`,
      );
      const expiresAt = expiresRes.rows[0].expires_at;
      await client.query(
        `INSERT INTO holds (id, event_id, user_id, status, expires_at, from_waitlist)
         VALUES ($1, $2, $3, 'active', $4, $5)`,
        [holdId, eventId, userId, expiresAt, options?.fromWaitlist ?? false],
      );
      for (const seatId of seatIds) {
        await client.query(
          `INSERT INTO hold_seats (hold_id, seat_id) VALUES ($1, $2)`,
          [holdId, seatId],
        );
        const upd = await client.query(
          `UPDATE seats SET active_hold_id = $1 WHERE seat_id = $2 AND active_hold_id IS NULL AND active_booking_id IS NULL
           RETURNING seat_id`,
          [holdId, seatId],
        );
        if (upd.rows.length === 0) {
          throw new ApiError('SEAT_UNAVAILABLE', 'Seat conflict during hold', 409);
        }
      }
      await client.query('COMMIT');
      await this.scheduleExpiry(holdId, expiresAt);
      return { holdId, seatIds, status: 'active' as const, expiresAt: expiresAt.toISOString() };
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  async scheduleExpiry(holdId: string, expiresAt: Date): Promise<void> {
    const delay = Math.max(0, expiresAt.getTime() - Date.now());
    await this.expiryQueue.add(
      'expire',
      { holdId },
      { jobId: `expire-${holdId}`, delay, removeOnComplete: true, removeOnFail: 100 },
    );
  }

  async confirmHold(holdId: string, userId: string): Promise<Booking> {
    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const holdRes = await client.query(
        `UPDATE holds SET status = 'confirmed'
         WHERE id = $1 AND user_id = $2 AND status = 'active' AND expires_at > NOW()
         RETURNING id, event_id`,
        [holdId, userId],
      );
      if (holdRes.rows.length === 0) {
        const check = await client.query(
          `SELECT status, expires_at, user_id FROM holds WHERE id = $1`,
          [holdId],
        );
        await client.query('ROLLBACK');
        if (check.rows.length === 0 || check.rows[0].user_id !== userId) {
          throw new ApiError('HOLD_NOT_FOUND', 'Hold not found', 404);
        }
        if (check.rows[0].status !== 'active') {
          throw new ApiError('HOLD_NOT_ACTIVE', 'Hold is not active', 409);
        }
        throw new ApiError('HOLD_EXPIRED', 'Hold has expired', 409);
      }
      const bookingId = uuidv4();
      await client.query(
        `INSERT INTO bookings (id, event_id, user_id, hold_id) VALUES ($1, $2, $3, $4)`,
        [bookingId, holdRes.rows[0].event_id, userId, holdId],
      );
      const seats = await client.query(
        `SELECT seat_id FROM hold_seats WHERE hold_id = $1`,
        [holdId],
      );
      const seatIds = seats.rows.map((r) => r.seat_id as string);
      for (const seatId of seatIds) {
        await client.query(
          `INSERT INTO booking_seats (booking_id, seat_id) VALUES ($1, $2)`,
          [bookingId, seatId],
        );
        await client.query(
          `UPDATE seats SET active_hold_id = NULL, active_booking_id = $1
           WHERE seat_id = $2 AND active_hold_id = $3`,
          [bookingId, seatId, holdId],
        );
      }
      await client.query('COMMIT');
      return { bookingId, seatIds };
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  async cancelHold(holdId: string, userId: string): Promise<void> {
    const released = await this.releaseHold(holdId, userId, 'cancelled');
    if (!released) {
      const pool = getPool();
      const check = await pool.query('SELECT user_id, status FROM holds WHERE id = $1', [holdId]);
      if (check.rows.length === 0 || check.rows[0].user_id !== userId) {
        throw new ApiError('HOLD_NOT_FOUND', 'Hold not found', 404);
      }
      throw new ApiError('HOLD_NOT_ACTIVE', 'Hold is not active', 409);
    }
  }

  async expireHold(holdId: string): Promise<boolean> {
    return this.releaseHold(holdId, null, 'expired');
  }

  private async releaseHold(
    holdId: string,
    userId: string | null,
    terminalStatus: 'expired' | 'cancelled',
  ): Promise<boolean> {
    const pool = getPool();
    const client = await pool.connect();
    const sectionsReleased = new Map<string, string[]>();
    try {
      await client.query('BEGIN');
      let holdRes;
      if (userId) {
        holdRes = await client.query(
          `UPDATE holds SET status = $3
           WHERE id = $1 AND user_id = $2 AND status = 'active'
           RETURNING id, event_id`,
          [holdId, userId, terminalStatus],
        );
      } else {
        holdRes = await client.query(
          `UPDATE holds SET status = 'expired'
           WHERE id = $1 AND status = 'active' AND expires_at <= NOW()
           RETURNING id, event_id`,
          [holdId],
        );
      }
      if (holdRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return false;
      }
      const seats = await client.query(
        `SELECT hs.seat_id, s.section FROM hold_seats hs
         JOIN seats s ON s.seat_id = hs.seat_id
         WHERE hs.hold_id = $1`,
        [holdId],
      );
      for (const row of seats.rows) {
        await client.query(
          `UPDATE seats SET active_hold_id = NULL WHERE seat_id = $1 AND active_hold_id = $2`,
          [row.seat_id, holdId],
        );
        const list = sectionsReleased.get(row.section as string) ?? [];
        list.push(row.seat_id as string);
        sectionsReleased.set(row.section as string, list);
      }
      await client.query('COMMIT');
      for (const [section, seatIds] of sectionsReleased) {
        await this.waitlistQueue.add(
          'offer',
          { eventId: holdRes.rows[0].event_id, section, releasedSeatIds: seatIds },
          { jobId: `waitlist-${holdId}-${section}`, removeOnComplete: true },
        );
      }
      return true;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  async processWaitlistOffers(
    eventId: string,
    section: string,
    releasedSeatIds: string[],
  ): Promise<void> {
    const pool = getPool();
    const client = await pool.connect();
    let offeredHoldId: string | null = null;
    let offeredExpiresAt: Date | null = null;
    let remaining: string[] = [];
    try {
      await client.query('BEGIN');
      // R7: offer using free seats in the section (not only the just-released ids).
      const freeInSection = await client.query(
        `SELECT seat_id FROM seats
         WHERE event_id = $1 AND section = $2
           AND active_hold_id IS NULL AND active_booking_id IS NULL
         ORDER BY seat_id FOR UPDATE`,
        [eventId, section],
      );
      let available = freeInSection.rows.map((r) => r.seat_id as string);
      if (available.length === 0) {
        await client.query('COMMIT');
        return;
      }
      // Prefer seating from the release batch when those seats are still free.
      const releasedFree = available.filter((id) => releasedSeatIds.includes(id));
      if (releasedFree.length > 0) {
        available = [...releasedFree, ...available.filter((id) => !releasedSeatIds.includes(id))];
      }
      const entries = await client.query(
        `SELECT id, user_id, seat_count FROM waitlist_entries
         WHERE event_id = $1 AND section = $2 AND status = 'waiting'
         ORDER BY position ASC FOR UPDATE`,
        [eventId, section],
      );
      for (const entry of entries.rows) {
        const needed = entry.seat_count as number;
        const userHold = await client.query(
          `SELECT id FROM holds WHERE event_id = $1 AND user_id = $2 AND status = 'active' LIMIT 1`,
          [eventId, entry.user_id],
        );
        if (userHold.rows.length > 0) {
          continue;
        }
        if (available.length < needed) {
          continue;
        }
        const picked = this.pickAdjacentSeats(available, needed);
        if (picked.length < needed) {
          continue;
        }
        const holdId = uuidv4();
        const expiresRes = await client.query<{ expires_at: Date }>(
          `SELECT NOW() + INTERVAL '10 minutes' AS expires_at`,
        );
        const expiresAt = expiresRes.rows[0].expires_at;
        await client.query(
          `INSERT INTO holds (id, event_id, user_id, status, expires_at, from_waitlist)
           VALUES ($1, $2, $3, 'active', $4, TRUE)`,
          [holdId, eventId, entry.user_id, expiresAt],
        );
        for (const seatId of picked) {
          await client.query(`INSERT INTO hold_seats (hold_id, seat_id) VALUES ($1, $2)`, [
            holdId,
            seatId,
          ]);
          const upd = await client.query(
            `UPDATE seats SET active_hold_id = $1
             WHERE seat_id = $2 AND active_hold_id IS NULL AND active_booking_id IS NULL
             RETURNING seat_id`,
            [holdId, seatId],
          );
          if (upd.rows.length === 0) {
            throw new Error('Seat taken during waitlist offer');
          }
        }
        await client.query(
          `UPDATE waitlist_entries SET status = 'offered', offer_hold_id = $1 WHERE id = $2`,
          [holdId, entry.id],
        );
        available = available.filter((id) => !picked.includes(id));
        offeredHoldId = holdId;
        offeredExpiresAt = expiresAt;
        remaining = available;
        break;
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    if (offeredHoldId && offeredExpiresAt) {
      await this.scheduleExpiry(offeredHoldId, offeredExpiresAt);
    }
    if (remaining.length > 0) {
      await this.waitlistQueue.add('offer', { eventId, section, releasedSeatIds: remaining });
    }
  }

  pickAdjacentSeats(available: string[], count: number): string[] {
    if (available.length < count) {
      return [];
    }
    const byRow = new Map<string, { section: string; row: number; number: number }[]>();
    for (const id of available) {
      const p = parseSeatId(id);
      if (!p) {
        continue;
      }
      const key = `${p.section}-${p.row}`;
      const list = byRow.get(key) ?? [];
      list.push({ section: p.section, row: p.row, number: p.number });
      byRow.set(key, list);
    }
    for (const list of byRow.values()) {
      list.sort((a, b) => a.number - b.number);
      for (let i = 0; i <= list.length - count; i++) {
        let consecutive = true;
        for (let j = 1; j < count; j++) {
          if (list[i + j].number !== list[i].number + j) {
            consecutive = false;
            break;
          }
        }
        if (consecutive) {
          return list.slice(i, i + count).map((s) => `${s.section}-${s.row}-${s.number}`);
        }
      }
    }
    return available.slice(0, count);
  }

  async joinWaitlist(
    eventId: string,
    userId: string,
    section: string,
    count: number,
  ): Promise<WaitlistEntry> {
    if (!['A', 'B', 'C', 'D', 'E'].includes(section)) {
      throw new ApiError('INVALID_REQUEST', 'Invalid section', 400);
    }
    if (count < 1 || count > 6) {
      throw new ApiError('INVALID_REQUEST', 'Count must be 1–6', 400);
    }
    const pool = getPool();
    try {
      const maxPos = await pool.query(
        `SELECT COALESCE(MAX(position), 0) + 1 AS next_pos FROM waitlist_entries
         WHERE event_id = $1 AND section = $2 AND status = 'waiting'`,
        [eventId, section],
      );
      const position = maxPos.rows[0].next_pos as number;
      const id = uuidv4();
      await pool.query(
        `INSERT INTO waitlist_entries (id, event_id, user_id, section, seat_count, status, position)
         VALUES ($1, $2, $3, $4, $5, 'waiting', $6)`,
        [id, eventId, userId, section, count, position],
      );
      return { entryId: id, section, count, status: 'waiting' as const, position };
    } catch (e: unknown) {
      if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === '23505') {
        throw new ApiError('ALREADY_ON_WAITLIST', 'Already on waitlist for this section', 409);
      }
      throw e;
    }
  }

  async cancelWaitlist(entryId: string, userId: string): Promise<void> {
    const pool = getPool();
    const res = await pool.query(
      `UPDATE waitlist_entries SET status = 'cancelled'
       WHERE id = $1 AND user_id = $2 AND status IN ('waiting', 'offered')`,
      [entryId, userId],
    );
    if (res.rowCount === 0) {
      throw new ApiError('HOLD_NOT_FOUND', 'Waitlist entry not found', 404);
    }
  }

  async getMe(userId: string): Promise<Me> {
    const pool = getPool();
    const holdRes = await pool.query<HoldRow>(
      `SELECT h.id, h.expires_at, h.from_waitlist,
              ARRAY(SELECT seat_id FROM hold_seats WHERE hold_id = h.id ORDER BY seat_id) AS seat_ids
       FROM holds h
       WHERE h.user_id = $1 AND h.status = 'active' AND h.expires_at > NOW()
       LIMIT 1`,
      [userId],
    );
    const bookings = await pool.query(
      `SELECT b.id AS booking_id,
              ARRAY(SELECT seat_id FROM booking_seats WHERE booking_id = b.id ORDER BY seat_id) AS seat_ids
       FROM bookings b WHERE b.user_id = $1 ORDER BY b.created_at DESC`,
      [userId],
    );
    const waitlist = await pool.query<{
      entry_id: string;
      section: string;
      count: number;
      status: WaitlistStatus;
      position: number;
    }>(
      `SELECT id AS entry_id, section, seat_count AS count, status, position
       FROM waitlist_entries
       WHERE user_id = $1 AND status IN ('waiting', 'offered')
       ORDER BY section, position`,
      [userId],
    );
    return {
      activeHold:
        holdRes.rows.length > 0
          ? {
              holdId: holdRes.rows[0].id,
              seatIds: holdRes.rows[0].seat_ids,
              expiresAt: new Date(holdRes.rows[0].expires_at).toISOString(),
              fromWaitlist: holdRes.rows[0].from_waitlist,
            }
          : null,
      bookings: bookings.rows.map((b) => ({
        bookingId: b.booking_id as string,
        seatIds: b.seat_ids as string[],
      })),
      waitlist: waitlist.rows.map((entry) => ({
        entryId: entry.entry_id,
        section: entry.section,
        count: Number(entry.count),
        status: entry.status,
        position: Number(entry.position),
      })),
    };
  }
}