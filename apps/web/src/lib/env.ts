/**
 * Browser/build-time public config.
 * Next only inlines NEXT_PUBLIC_* when the env key is a **string literal**
 * (`process.env.NEXT_PUBLIC_FOO`). Dynamic `process.env[name]` stays empty in
 * the client bundle and would wrongly fall back to localhost on Render.
 */

function intLiteral(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function listLiteral(raw: string | undefined, fallback: string): string[] {
  const value = (raw && raw.trim() !== '' ? raw : fallback).trim();
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const publicEnv = {
  apiUrl: (
    process.env.NEXT_PUBLIC_API_URL && process.env.NEXT_PUBLIC_API_URL.trim() !== ''
      ? process.env.NEXT_PUBLIC_API_URL.trim()
      : 'http://localhost:8080'
  ),
  pollIntervalMs: intLiteral(process.env.NEXT_PUBLIC_POLL_INTERVAL_MS, 1500),
  seatSections: listLiteral(process.env.NEXT_PUBLIC_SEAT_SECTIONS, 'A,B,C,D,E'),
  userIdMax: intLiteral(process.env.NEXT_PUBLIC_USER_ID_MAX, 50),
  maxSeatsPerHold: intLiteral(process.env.NEXT_PUBLIC_MAX_SEATS_PER_HOLD, 6),
  holdDurationMinutes: intLiteral(process.env.NEXT_PUBLIC_HOLD_DURATION_MINUTES, 10),
  eventName: (
    process.env.NEXT_PUBLIC_EVENT_NAME && process.env.NEXT_PUBLIC_EVENT_NAME.trim() !== ''
      ? process.env.NEXT_PUBLIC_EVENT_NAME.trim()
      : 'Summer Concert'
  ),
  defaultLocale: process.env.NEXT_PUBLIC_DEFAULT_LOCALE === 'en' ? 'en' : 'ar',
} as const;
