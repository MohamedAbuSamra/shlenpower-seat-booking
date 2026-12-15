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
} from '@shlenpower/contracts';
import { ApiError } from '../common/api-error';
import { env } from '../config/env';
import { DatabaseService } from '../db/database.service';
import { isValidSection, parseSeatId, validateSeatIds } from '../domain/seat-utils';
import { HOLD_EXPIRY_QUEUE, WAITLIST_OFFER_QUEUE } from '../queue/queue.constants';
import { SeatsRealtimePublisher } from '../realtime/seats-realtime.publisher';
import { BookingRepository } from '../repositories/booking.repository';

/**
 * Application / service layer — business rules only.
 * Controllers handle HTTP; BookingRepository owns SQL.
 */
@Injectable()
export class BookingService {
  constructor(
    private readonly db: DatabaseService,
    private readonly repo: BookingRepository,
    private readonly seatsRealtime: SeatsRealtimePublisher,
    @InjectQueue(HOLD_EXPIRY_QUEUE) private readonly expiryQueue: Queue,
    @InjectQueue(WAITLIST_OFFER_QUEUE) private readonly waitlistQueue: Queue,
  ) {}

  async getEvent(eventId: string): Promise<EventInfo> {
    const event = await this.repo.findEventById(eventId);
    if (!event) {
      throw new ApiError('INVALID_REQUEST', 'Event not found', 404);
    }
    const sections = await this.repo.listSections(eventId);
    return {
      id: event.id,
      name: event.name,
      startsAt: new Date(event.starts_at).toISOString(),
      timezone: event.timezone,
      sections,
    };
  }

  async getCurrentEvent(): Promise<EventInfo> {
    const id = await this.repo.findCurrentEventId();
    if (!id) {
      throw new ApiError('INVALID_REQUEST', 'No event available', 404);
    }
    return this.getEvent(id);
  }

  async listSeats(eventId: string, userId: string): Promise<Seat[]> {
    const rows = await this.repo.listSeatRows(eventId);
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

    const holdId = uuidv4();
    const expiresAt = await this.db.withTransaction(async (client) => {
      if (await this.repo.lockActiveUserHold(client, eventId, userId)) {
        throw new ApiError('ACTIVE_HOLD_EXISTS', 'User already has an active hold', 409);
      }

      const seatRows = await this.repo.lockSeatsForHold(client, eventId, seatIds);
      if (seatRows.length !== seatIds.length) {
        throw new ApiError('INVALID_REQUEST', 'Unknown seat id', 400);
      }

      const unavailable = seatRows
        .filter((r) => r.active_hold_id || r.active_booking_id)
        .map((r) => r.seat_id);
      if (unavailable.length > 0) {
        throw new ApiError(
          'SEAT_UNAVAILABLE',
          `Seats ${unavailable.join(' and ')} are not free`,
          409,
          { unavailable },
        );
      }

      const expires = await this.repo.nextHoldExpiry(client);
      await this.repo.insertHold(
        client,
        holdId,
        eventId,
        userId,
        expires,
        options?.fromWaitlist ?? false,
      );

      for (const seatId of seatIds) {
        await this.repo.insertHoldSeat(client, holdId, seatId);
        const claimed = await this.repo.claimSeatForHold(client, holdId, seatId);
        if (!claimed) {
          throw new ApiError('SEAT_UNAVAILABLE', 'Seat conflict during hold', 409);
        }
      }
      return expires;
    });

    await this.scheduleExpiry(holdId, expiresAt);
    await this.seatsRealtime.publish(eventId, 'hold');
    return {
      holdId,
      seatIds,
      status: 'active',
      expiresAt: expiresAt.toISOString(),
    };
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
    const booking = await this.db.withTransaction(async (client) => {
      const hold = await this.repo.confirmActiveHold(client, holdId, userId);
      if (!hold) {
        const check = await this.repo.findHoldMeta(client, holdId);
        if (!check || check.user_id !== userId) {
          throw new ApiError('HOLD_NOT_FOUND', 'Hold not found', 404);
        }
        if (check.status !== 'active') {
          throw new ApiError('HOLD_NOT_ACTIVE', 'Hold is not active', 409);
        }
        throw new ApiError('HOLD_EXPIRED', 'Hold has expired', 409);
      }

      const bookingId = uuidv4();
      await this.repo.insertBooking(client, bookingId, hold.event_id, userId, holdId);
      const seatIds = await this.repo.listHoldSeatIds(client, holdId);
      for (const seatId of seatIds) {
        await this.repo.insertBookingSeat(client, bookingId, seatId);
        await this.repo.moveSeatHoldToBooking(client, bookingId, seatId, holdId);
      }
      return { bookingId, seatIds, eventId: hold.event_id };
    });
    await this.seatsRealtime.publish(booking.eventId, 'confirm');
    return { bookingId: booking.bookingId, seatIds: booking.seatIds };
  }

  async cancelHold(holdId: string, userId: string): Promise<void> {
    const released = await this.releaseHold(holdId, userId, 'cancelled');
    if (!released) {
      const check = await this.repo.findHoldMeta(this.db.pool, holdId);
      if (!check || check.user_id !== userId) {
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
    const sectionsReleased = new Map<string, string[]>();
    let eventId: string | null = null;

    const released = await this.db.withTransaction(async (client) => {
      const holdRes = userId
        ? await this.repo.releaseHoldAsUser(client, holdId, userId, terminalStatus)
        : await this.repo.releaseHoldAsExpired(client, holdId);

      if (!holdRes) {
        return false;
      }

      eventId = holdRes.event_id;
      const seats = await this.repo.listHoldSeatsWithSection(client, holdId);
      for (const row of seats) {
        await this.repo.clearSeatHold(client, row.seat_id, holdId);
        const list = sectionsReleased.get(row.section) ?? [];
        list.push(row.seat_id);
        sectionsReleased.set(row.section, list);
      }
      return true;
    });

    if (!released || !eventId) {
      return false;
    }

    await this.seatsRealtime.publish(
      eventId,
      terminalStatus === 'expired' ? 'expire' : 'cancel',
    );

    for (const [section, seatIds] of sectionsReleased) {
      await this.waitlistQueue.add(
        'offer',
        { eventId, section, releasedSeatIds: seatIds },
        { jobId: `waitlist-${holdId}-${section}`, removeOnComplete: true },
      );
    }
    return true;
  }

  async processWaitlistOffers(
    eventId: string,
    section: string,
    releasedSeatIds: string[],
  ): Promise<void> {
    let offeredHoldId: string | null = null;
    let offeredExpiresAt: Date | null = null;
    let remaining: string[] = [];

    await this.db.withTransaction(async (client) => {
      let available = await this.repo.lockFreeSeatsInSection(client, eventId, section);
      if (available.length === 0) {
        return;
      }

      const releasedFree = available.filter((id) => releasedSeatIds.includes(id));
      if (releasedFree.length > 0) {
        available = [...releasedFree, ...available.filter((id) => !releasedSeatIds.includes(id))];
      }

      const entries = await this.repo.lockWaitingEntries(client, eventId, section);
      for (const entry of entries) {
        const needed = entry.seat_count;
        if (await this.repo.userHasActiveHold(client, eventId, entry.user_id)) {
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
        const expiresAt = await this.repo.nextHoldExpiry(client);
        await this.repo.insertHold(client, holdId, eventId, entry.user_id, expiresAt, true);
        for (const seatId of picked) {
          await this.repo.insertHoldSeat(client, holdId, seatId);
          const claimed = await this.repo.claimSeatForHold(client, holdId, seatId);
          if (!claimed) {
            throw new Error('Seat taken during waitlist offer');
          }
        }
        await this.repo.markWaitlistOffered(client, entry.id, holdId);
        available = available.filter((id) => !picked.includes(id));
        offeredHoldId = holdId;
        offeredExpiresAt = expiresAt;
        remaining = available;
        break;
      }
    });

    if (offeredHoldId && offeredExpiresAt) {
      await this.scheduleExpiry(offeredHoldId, offeredExpiresAt);
      await this.seatsRealtime.publish(eventId, 'waitlist_offer');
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
    if (!isValidSection(section)) {
      throw new ApiError('INVALID_REQUEST', 'Invalid section', 400);
    }
    if (count < 1 || count > env.maxSeatsPerHold) {
      throw new ApiError(
        'INVALID_REQUEST',
        `Count must be 1–${env.maxSeatsPerHold}`,
        400,
      );
    }

    try {
      const position = await this.repo.nextWaitlistPosition(eventId, section);
      const id = uuidv4();
      await this.repo.insertWaitlistEntry(id, eventId, userId, section, count, position);
      return { entryId: id, section, count, status: 'waiting', position };
    } catch (e: unknown) {
      if (this.repo.isUniqueViolation(e)) {
        throw new ApiError('ALREADY_ON_WAITLIST', 'Already on waitlist for this section', 409);
      }
      throw e;
    }
  }

  async cancelWaitlist(entryId: string, userId: string): Promise<void> {
    const updated = await this.repo.cancelWaitlistEntry(entryId, userId);
    if (updated === 0) {
      throw new ApiError('HOLD_NOT_FOUND', 'Waitlist entry not found', 404);
    }
  }

  async getMe(userId: string): Promise<Me> {
    const hold = await this.repo.findActiveHoldForUser(userId);
    const bookings = await this.repo.listBookingsForUser(userId);
    const waitlist = await this.repo.listWaitlistForUser(userId);
    return {
      activeHold: hold
        ? {
            holdId: hold.id,
            seatIds: hold.seat_ids,
            expiresAt: new Date(hold.expires_at).toISOString(),
            fromWaitlist: hold.from_waitlist,
          }
        : null,
      bookings: bookings.map((b) => ({
        bookingId: b.booking_id,
        seatIds: b.seat_ids,
      })),
      waitlist: waitlist.map((entry) => ({
        entryId: entry.entry_id,
        section: entry.section,
        count: Number(entry.count),
        status: entry.status,
        position: Number(entry.position),
      })),
    };
  }
}
