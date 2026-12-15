import { Locale, normalizeEmail, validateEmail } from '@/lib/i18n';

export const STORAGE_EMAIL = 'booking-user-email';
export const STORAGE_LOCALE = 'booking-locale';
export const LEGACY_STORAGE_NAME = 'booking-user-name';
export const DEFAULT_SECTIONS = ['A', 'B', 'C', 'D', 'E'];

export function readStoredEmail(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const stored =
    localStorage.getItem(STORAGE_EMAIL) ?? localStorage.getItem(LEGACY_STORAGE_NAME) ?? '';
  if (stored.includes('@') && validateEmail(stored) === 'ok') {
    return normalizeEmail(stored);
  }
  if (stored) {
    localStorage.removeItem(LEGACY_STORAGE_NAME);
  }
  return null;
}

export function writeStoredEmail(email: string): string {
  const normalized = normalizeEmail(email);
  localStorage.setItem(STORAGE_EMAIL, normalized);
  localStorage.removeItem(LEGACY_STORAGE_NAME);
  return normalized;
}

export function clearStoredEmail(): void {
  localStorage.removeItem(STORAGE_EMAIL);
  localStorage.removeItem(LEGACY_STORAGE_NAME);
}

export function readStoredLocale(): Locale {
  if (typeof window === 'undefined') {
    return 'ar';
  }
  const stored = localStorage.getItem(STORAGE_LOCALE);
  if (stored === 'ar' || stored === 'en') {
    return stored;
  }
  localStorage.setItem(STORAGE_LOCALE, 'ar');
  return 'ar';
}

export function writeStoredLocale(locale: Locale): void {
  localStorage.setItem(STORAGE_LOCALE, locale);
}
