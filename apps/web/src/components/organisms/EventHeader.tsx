'use client';

import { Button } from '@/components/atoms/Button';
import { UserChip } from '@/components/atoms/UserChip';
import { LanguageToggle } from '@/components/molecules/LanguageToggle';
import type { Locale, Messages } from '@/lib/i18n';
import { formatEventTime } from '@/lib/time';

type Props = {
  locale: Locale;
  t: Messages;
  email: string;
  eventName: string | null;
  startsAt: string | null;
  timezone: string | null;
  onLocaleChange: (locale: Locale) => void;
  onChangeEmail: () => void;
};

export function EventHeader({
  locale,
  t,
  email,
  eventName,
  startsAt,
  timezone,
  onLocaleChange,
  onChangeEmail,
}: Props) {
  return (
    <header className="event-line">
      <strong>{eventName ?? t.loading}</strong>
      {startsAt && timezone ? (
        <span>{formatEventTime(startsAt, timezone, locale)}</span>
      ) : null}
      <div className="event-tools">
        <UserChip email={email} />
        <LanguageToggle locale={locale} label={t.language} onChange={onLocaleChange} />
        <Button variant="ghost" onClick={onChangeEmail}>
          {t.changeEmail}
        </Button>
      </div>
    </header>
  );
}
