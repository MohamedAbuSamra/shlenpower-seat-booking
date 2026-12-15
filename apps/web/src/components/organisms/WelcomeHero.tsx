'use client';

import { Button } from '@/components/atoms/Button';
import { ErrorText } from '@/components/atoms/ErrorText';
import { TextInput } from '@/components/atoms/TextInput';
import { Field } from '@/components/molecules/Field';
import { LanguageToggle } from '@/components/molecules/LanguageToggle';
import type { Locale, Messages } from '@/lib/i18n';

type Props = {
  locale: Locale;
  t: Messages;
  email: string;
  emailOk: boolean;
  gateError: string;
  onEmailChange: (value: string) => void;
  onLocaleChange: (locale: Locale) => void;
  onEnter: () => void;
};

export function WelcomeHero({
  locale,
  t,
  email,
  emailOk,
  gateError,
  onEmailChange,
  onLocaleChange,
  onEnter,
}: Props) {
  return (
    <section className="hero">
      <div className="hero-chrome">
        <LanguageToggle locale={locale} label={t.language} onChange={onLocaleChange} />
      </div>
      <h1 className="brand">
        <span className="brand-name">{t.brand}</span>
        <span className="brand-line">{t.brandLine}</span>
      </h1>
      <p className="hero-copy">{t.tagline}</p>
      <div className="hero-actions">
        <Field id="user-email" label={t.yourEmail} hint={t.emailHint}>
          <TextInput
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
        </Field>
        <Button variant="primary" onClick={onEnter} disabled={!emailOk}>
          {t.enter}
        </Button>
      </div>
      {gateError ? <ErrorText>{gateError}</ErrorText> : null}
    </section>
  );
}
