'use client';

import type { Locale, Messages } from '@/lib/i18n';
import { LanguageToggle } from '@/components/LanguageToggle';

type Props = {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  t: Messages;
  email: string;
  emailOk: boolean;
  gateError: string;
  onEmailChange: (value: string) => void;
  onLocaleChange: (locale: Locale) => void;
  onEnter: () => void;
};

export function WelcomeGate({
  locale,
  dir,
  t,
  email,
  emailOk,
  gateError,
  onEmailChange,
  onLocaleChange,
  onEnter,
}: Props) {
  return (
    <div className="app" dir={dir}>
      <section className="hero">
        <LanguageToggle locale={locale} label={t.language} onChange={onLocaleChange} />
        <h1 className="brand">
          <span className="brand-name">{t.brand}</span>
          <span className="brand-line">{t.brandLine}</span>
        </h1>
        <p className="hero-copy">{t.tagline}</p>
        <div className="hero-actions">
          <div className="field">
            <label htmlFor="user-email">{t.yourEmail}</label>
            <input
              id="user-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              dir="ltr"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onEnter();
                }
              }}
            />
            <span className="field-hint">{t.emailHint}</span>
          </div>
          <button type="button" className="btn btn-primary" onClick={onEnter} disabled={!emailOk}>
            {t.enter}
          </button>
        </div>
        {gateError ? <p className="error">{gateError}</p> : null}
      </section>
    </div>
  );
}
