'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n';

type Props = {
  locale: Locale;
  label: string;
  onChange: (locale: Locale) => void;
};

const OPTIONS: { value: Locale; short: string; full: string }[] = [
  { value: 'ar', short: 'ع', full: 'العربية' },
  { value: 'en', short: 'EN', full: 'English' },
];

function GlobeIcon() {
  return (
    <svg className="lang-dropdown__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M3.5 12h17M12 3.5c2.5 2.6 3.75 5.4 3.75 8.5S14.5 17.9 12 20.5C9.5 17.9 8.25 15.1 8.25 12S9.5 6.1 12 3.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={open ? 'lang-dropdown__chevron is-open' : 'lang-dropdown__chevron'}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6.5 9.5 12 15l5.5-5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LanguageToggle({ locale, label, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = OPTIONS.find((o) => o.value === locale) ?? OPTIONS[0];

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="lang-dropdown" ref={rootRef}>
      <button
        type="button"
        className="lang-dropdown__trigger"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        <GlobeIcon />
        <span className="lang-dropdown__value">{current.full}</span>
        <ChevronIcon open={open} />
      </button>
      {open ? (
        <ul
          id={listId}
          className="lang-dropdown__menu"
          role="listbox"
          aria-label={label}
        >
          {OPTIONS.map((option) => (
            <li key={option.value} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={option.value === locale}
                className={
                  option.value === locale
                    ? 'lang-dropdown__option is-active'
                    : 'lang-dropdown__option'
                }
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                <span className="lang-dropdown__option-short">{option.short}</span>
                <span>{option.full}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
