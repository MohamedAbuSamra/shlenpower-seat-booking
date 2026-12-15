CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  timezone TEXT NOT NULL
);

CREATE TABLE seats (
  seat_id TEXT PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  section CHAR(1) NOT NULL,
  row_num INT NOT NULL,
  seat_number INT NOT NULL,
  active_hold_id UUID,
  active_booking_id UUID,
  CONSTRAINT seats_single_reservation CHECK (
    (active_hold_id IS NULL AND active_booking_id IS NULL)
    OR (active_hold_id IS NOT NULL AND active_booking_id IS NULL)
    OR (active_hold_id IS NULL AND active_booking_id IS NOT NULL)
  )
);

CREATE INDEX idx_seats_event_section ON seats(event_id, section);

CREATE TABLE holds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'confirmed', 'expired', 'cancelled')),
  expires_at TIMESTAMPTZ NOT NULL,
  from_waitlist BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_holds_user_active ON holds(event_id, user_id) WHERE status = 'active';
CREATE INDEX idx_holds_expiry ON holds(status, expires_at) WHERE status = 'active';

CREATE TABLE hold_seats (
  hold_id UUID NOT NULL REFERENCES holds(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL REFERENCES seats(seat_id),
  PRIMARY KEY (hold_id, seat_id)
);

CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  hold_id UUID REFERENCES holds(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE booking_seats (
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL REFERENCES seats(seat_id),
  PRIMARY KEY (booking_id, seat_id)
);

CREATE TABLE waitlist_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  section CHAR(1) NOT NULL,
  seat_count INT NOT NULL CHECK (seat_count BETWEEN 1 AND 6),
  status TEXT NOT NULL CHECK (status IN ('waiting', 'offered', 'cancelled')),
  position INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  offer_hold_id UUID REFERENCES holds(id)
);

CREATE UNIQUE INDEX idx_waitlist_user_waiting ON waitlist_entries(event_id, user_id, section)
  WHERE status = 'waiting';

CREATE TABLE schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);