export type ErrorCode =
  | 'INVALID_REQUEST'
  | 'SEAT_UNAVAILABLE'
  | 'ACTIVE_HOLD_EXISTS'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'RATE_LIMITED'
  | 'HOLD_NOT_FOUND'
  | 'HOLD_EXPIRED'
  | 'HOLD_NOT_ACTIVE'
  | 'ALREADY_ON_WAITLIST';

export type SeatStatus = 'free' | 'held' | 'booked' | 'mine';

export type WaitlistStatus = 'waiting' | 'offered' | 'cancelled';

export interface Seat {
  seatId: string;
  section: string;
  row: number;
  number: number;
  status: SeatStatus;
}

export interface EventInfo {
  id: string;
  name: string;
  startsAt: string;
  timezone: string;
  sections: string[];
}

export interface Hold {
  holdId: string;
  seatIds: string[];
  status: 'active';
  expiresAt: string;
}

export interface ActiveHold {
  holdId: string;
  seatIds: string[];
  expiresAt: string;
  fromWaitlist: boolean;
}

export interface Booking {
  bookingId: string;
  seatIds: string[];
}

export interface WaitlistEntry {
  entryId: string;
  section: string;
  count: number;
  status: WaitlistStatus;
  position: number;
}

export interface Me {
  activeHold: ActiveHold | null;
  bookings: Booking[];
  waitlist: WaitlistEntry[];
}

export interface CreateHoldRequest {
  seatIds: string[];
}

export interface JoinWaitlistRequest {
  section: string;
  count: number;
}

export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  unavailable?: string[];
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  database: 'up' | 'down';
  redis: 'up' | 'down';
}

/** Socket.IO live seat-map sync (clients refetch `/seats` + `/me`). */
export type SeatsChangedReason =
  | 'hold'
  | 'confirm'
  | 'cancel'
  | 'expire'
  | 'waitlist_offer';

export interface SeatsChangedEvent {
  eventId: string;
  reason: SeatsChangedReason;
  at: string;
}

export const SEATS_CHANGED_EVENT = 'seats:changed' as const;
export const SEATS_JOIN_EVENT = 'join' as const;
