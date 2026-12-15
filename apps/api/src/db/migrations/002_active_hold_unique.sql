-- R2: at most one active hold per user per event (enforced in DB, not only in app code)
CREATE UNIQUE INDEX IF NOT EXISTS idx_holds_one_active_per_user
  ON holds(event_id, user_id)
  WHERE status = 'active';
