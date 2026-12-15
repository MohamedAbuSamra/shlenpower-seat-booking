'use client';

import { useRef } from 'react';
import { Button } from '@/components/atoms/Button';
import { ErrorText } from '@/components/atoms/ErrorText';
import { TextInput } from '@/components/atoms/TextInput';
import { Field } from '@/components/molecules/Field';
import { LanguageToggle } from '@/components/molecules/LanguageToggle';
import type { Locale, Messages } from '@/lib/i18n';
import { validateEmail } from '@/lib/i18n';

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

function disabledReason(email: string, t: Messages): string {
  if (!email.trim()) {
    return t.enterNeedsEmail;
  }
  if (validateEmail(email) === 'too_long') {
    return t.emailTooLong;
  }
  return t.emailInvalid;
}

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
  const emailRef = useRef<HTMLInputElement>(null);
  const ctaHintId = 'gate-cta-hint';
  const whyDisabled = !emailOk ? disabledReason(email, t) : null;

  const onCtaClick = () => {
    if (!emailOk) {
      emailRef.current?.focus();
      return;
    }
    onEnter();
  };

  return (
    <section className="hero">
      <div className="page-chrome">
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
            ref={emailRef}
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
                onCtaClick();
              }
            }}
          />
        </Field>
        <div className="hero-cta">
          <Button
            variant="primary"
            onClick={onCtaClick}
            aria-disabled={!emailOk}
            aria-describedby={whyDisabled ? ctaHintId : undefined}
          >
            {t.enter}
          </Button>
          {whyDisabled ? (
            <p id={ctaHintId} className="cta-hint" role="status">
              {whyDisabled}
            </p>
          ) : null}
        </div>
      </div>
      {gateError ? <ErrorText>{gateError}</ErrorText> : null}
    </section>
  );
}
