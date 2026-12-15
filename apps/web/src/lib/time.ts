import type { Locale } from '@/lib/i18n';

export type EventTimeParts = {
  date: string;
  time: string;
  timezone: string;
};

/** Structured event time for chip UI (AR/EN). */
export function formatEventTimeParts(
  startsAt: string,
  eventTz: string,
  locale: Locale,
): EventTimeParts {
  const d = new Date(startsAt);
  const tag = locale === 'ar' ? 'ar' : 'en';
  const date = new Intl.DateTimeFormat(tag, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    timeZone: eventTz,
  }).format(d);
  const time = new Intl.DateTimeFormat(tag, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: eventTz,
  }).format(d);
  return { date, time, timezone: eventTz };
}

export function formatEventTime(startsAt: string, eventTz: string, locale: Locale): string {
  const { date, time, timezone } = formatEventTimeParts(startsAt, eventTz, locale);
  return `${date}، ${time} · ${timezone}`;
}

export function formatCountdown(expiresAt: string, nowMs = Date.now()): string {
  const ms = new Date(expiresAt).getTime() - nowMs;
  if (ms <= 0) {
    return '0:00';
  }
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
