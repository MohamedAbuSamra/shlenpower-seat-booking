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
        <span className="lang-dropdown__value">{current.full}</span>
        <span className="lang-dropdown__chevron" aria-hidden="true" />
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
