/**
 * Central API env — every tunable value lives here (loaded from process.env / .env*).
 * Docker, Render, and scripts/run-with-env.js inject these; local defaults match .env.example.
 */

function str(name: string, fallback: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  return value.trim();
}

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) {
    throw new Error(`Env ${name} must be a number (got ${raw})`);
  }
  return n;
}

function list(name: string, fallback: string): string[] {
  return str(name, fallback)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const env = {
  databaseUrl: str(
    'DATABASE_URL',
    'postgres://USER:PASSWORD@localhost:5432/booking',
  ),
  redisUrl: str('REDIS_URL', 'redis://localhost:6379'),
  port: int('PORT', 3001),
  instanceId: str('INSTANCE_ID', 'local'),
  workerId: str('WORKER_ID', 'local'),
  corsOrigin: process.env.CORS_ORIGIN?.trim() || undefined,
  apiBaseUrl: str('API_BASE_URL', 'http://localhost:8080'),

  holdDurationMinutes: int('HOLD_DURATION_MINUTES', 10),
  maxSeatsPerHold: int('MAX_SEATS_PER_HOLD', 6),
  seatSections: list('SEAT_SECTIONS', 'A,B,C,D,E'),
  seatRows: int('SEAT_ROWS', 10),
  seatNumbers: int('SEAT_NUMBERS', 10),

  holdRateLimit: int('HOLD_RATE_LIMIT', 10),
  holdRateWindowSeconds: int('HOLD_RATE_WINDOW_SECONDS', 60),
  userIdMax: int('USER_ID_MAX', 50),
  healthTimeoutMs: int('HEALTH_TIMEOUT_MS', 2500),

  seedEventName: str('SEED_EVENT_NAME', 'Summer Concert'),
  /** UTC ISO instant for the seeded event start. */
  seedEventStartsAt: str('SEED_EVENT_STARTS_AT', '2027-06-20T17:00:00.000Z'),
  seedEventTimezone: str('SEED_EVENT_TIMEZONE', 'Asia/Amman'),
} as const;

export type AppEnv = typeof env;
