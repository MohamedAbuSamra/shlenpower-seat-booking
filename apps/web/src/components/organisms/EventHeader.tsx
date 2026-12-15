'use client';

import { LanguageToggle } from '@/components/molecules/LanguageToggle';
import type { Locale, Messages } from '@/lib/i18n';
import { formatEventTimeParts } from '@/lib/time';

type Props = {
  locale: Locale;
  t: Messages;
  eventName: string | null;
  startsAt: string | null;
  timezone: string | null;
  onLocaleChange: (locale: Locale) => void;
  onBack: () => void;
};

function BackArrow() {
  return (
    <svg
      className="hall-back__arrow"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M14.5 5.5 8 12l6.5 6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Hall intro: back alone, then title + chips (email lives in the sidebar). */
export function EventHeader({
  locale,
  t,
  eventName,
  startsAt,
  timezone,
  onLocaleChange,
  onBack,
}: Props) {
  const timeParts =
    startsAt && timezone ? formatEventTimeParts(startsAt, timezone, locale) : null;

  return (
    <>
      <div className="page-chrome">
        <LanguageToggle locale={locale} label={t.language} onChange={onLocaleChange} />
      </div>
      <header className="hall-intro">
        <button type="button" className="hall-back" onClick={onBack}>
          <BackArrow />
          <span>{t.back}</span>
        </button>
        <div className="hall-intro__copy">
          <h1 className="hall-intro__title">{eventName ?? t.loading}</h1>
        </div>
        {timeParts ? (
          <ul className="event-chips" aria-label={t.event}>
            <li className="event-chip">{timeParts.date}</li>
            <li className="event-chip">{timeParts.time}</li>
            <li className="event-chip event-chip--tz seat-id">{timeParts.timezone}</li>
          </ul>
        ) : null}
      </header>
    </>
  );
}
