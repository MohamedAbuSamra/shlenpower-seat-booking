import type { Locale } from '@/lib/i18n';

export function formatEventTime(startsAt: string, eventTz: string, locale: Locale): string {
  const d = new Date(startsAt);
  const viewer = Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
  const inEvent = new Intl.DateTimeFormat('en', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: eventTz,
  }).format(d);
  return `${viewer} (${eventTz} ${inEvent})`;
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
