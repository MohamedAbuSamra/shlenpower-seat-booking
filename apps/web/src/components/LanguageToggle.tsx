'use client';

import type { Locale } from '@/lib/i18n';

type Props = {
  locale: Locale;
  label: string;
  onChange: (locale: Locale) => void;
};

export function LanguageToggle({ locale, label, onChange }: Props) {
  return (
    <div className="lang-toggle" aria-label={label}>
      <button
        type="button"
        className={locale === 'en' ? 'active' : ''}
        onClick={() => onChange('en')}
      >
        EN
      </button>
      <button
        type="button"
        className={locale === 'ar' ? 'active' : ''}
        onClick={() => onChange('ar')}
      >
        ع
      </button>
    </div>
  );
}
