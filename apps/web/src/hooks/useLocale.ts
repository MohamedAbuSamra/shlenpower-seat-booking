'use client';

import { useEffect, useState } from 'react';
import { Locale, messages } from '@/lib/i18n';
import { readStoredLocale, writeStoredLocale } from '@/lib/session';

export function useLocale() {
  const [locale, setLocaleState] = useState<Locale>('ar');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLocaleState(readStoredLocale());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale, ready]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    writeStoredLocale(next);
  };

  return {
    locale,
    setLocale,
    ready,
    t: messages[locale],
    dir: (locale === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
  };
}
