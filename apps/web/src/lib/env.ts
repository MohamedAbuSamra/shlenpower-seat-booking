/**
 * Browser/build-time public config (Next inlines NEXT_PUBLIC_* at build).
 * Values come from apps/web/.env* or root scripts/run-with-env.js.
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
  return Number.isFinite(n) ? n : fallback;
}

function list(name: string, fallback: string): string[] {
  return str(name, fallback)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const publicEnv = {
  apiUrl: str('NEXT_PUBLIC_API_URL', 'http://localhost:8080'),
  pollIntervalMs: int('NEXT_PUBLIC_POLL_INTERVAL_MS', 1500),
  seatSections: list('NEXT_PUBLIC_SEAT_SECTIONS', 'A,B,C,D,E'),
  userIdMax: int('NEXT_PUBLIC_USER_ID_MAX', 50),
  maxSeatsPerHold: int('NEXT_PUBLIC_MAX_SEATS_PER_HOLD', 6),
  holdDurationMinutes: int('NEXT_PUBLIC_HOLD_DURATION_MINUTES', 10),
  eventName: str('NEXT_PUBLIC_EVENT_NAME', 'Summer Concert'),
  defaultLocale: str('NEXT_PUBLIC_DEFAULT_LOCALE', 'ar') === 'en' ? 'en' : 'ar',
} as const;
