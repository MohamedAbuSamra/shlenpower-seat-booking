'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ErrorCode, EventInfo, Hold, Me, Seat } from '@shlenpower/contracts';
import { BookingSidebar } from '@/components/BookingSidebar';
import { LanguageToggle } from '@/components/LanguageToggle';
import { SeatMap } from '@/components/SeatMap';
import { SelectionDock } from '@/components/SelectionDock';
import { WelcomeGate } from '@/components/WelcomeGate';
import { apiFetch } from '@/lib/api';
import { Locale, messages, normalizeEmail, validateEmail } from '@/lib/i18n';
import { groupSeatsBySection } from '@/lib/seats';
import { formatCountdown, formatEventTime } from '@/lib/time';

const STORAGE_EMAIL = 'booking-user-email';
const STORAGE_LOCALE = 'booking-locale';
const DEFAULT_SECTIONS = ['A', 'B', 'C', 'D', 'E'];

export default function HomePage() {
  const [locale, setLocale] = useState<Locale>('ar');
  const [email, setEmail] = useState('');
  const [entered, setEntered] = useState(false);
  const [event, setEvent] = useState<EventInfo | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [gateError, setGateError] = useState('');
  const [waitSection, setWaitSection] = useState('A');
  const [waitCount, setWaitCount] = useState(2);
  const [countdown, setCountdown] = useState('');
  const [busy, setBusy] = useState(false);
  const t = messages[locale];
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const emailOk = validateEmail(email) === 'ok';

  useEffect(() => {
    const storedEmail =
      localStorage.getItem(STORAGE_EMAIL) ?? localStorage.getItem('booking-user-name') ?? '';
    if (storedEmail.includes('@') && validateEmail(storedEmail) === 'ok') {
      const normalized = normalizeEmail(storedEmail);
      setEmail(normalized);
      setEntered(true);
    } else if (storedEmail) {
      localStorage.removeItem('booking-user-name');
    }
    const stored = localStorage.getItem(STORAGE_LOCALE) as Locale | null;
    if (stored === 'ar' || stored === 'en') {
      setLocale(stored);
    } else {
      setLocale('ar');
      localStorage.setItem(STORAGE_LOCALE, 'ar');
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  const setLocalePersist = (next: Locale) => {
    setLocale(next);
    localStorage.setItem(STORAGE_LOCALE, next);
  };

  const refresh = useCallback(async () => {
    if (!email.trim()) {
      return;
    }
    const ev = await apiFetch<EventInfo>('/events/current', email);
    if (ev.data) {
      setEvent(ev.data);
      const seatRes = await apiFetch<Seat[]>(`/events/${ev.data.id}/seats`, email);
      if (seatRes.data) {
        setSeats(seatRes.data);
      }
    }
    const meRes = await apiFetch<Me>('/me', email);
    if (meRes.data) {
      setMe(meRes.data);
    }
  }, [email]);

  useEffect(() => {
    if (!entered) {
      return;
    }
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, 1500);
    return () => clearInterval(timer);
  }, [refresh, entered]);

  useEffect(() => {
    const hold = me?.activeHold;
    if (!hold) {
      setCountdown('');
      return;
    }
    const tick = () => setCountdown(formatCountdown(hold.expiresAt));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [me?.activeHold]);

  const sections = useMemo(() => groupSeatsBySection(seats), [seats]);

  const showError = (code: string, retryAfter?: number) => {
    const msg = t.errors[code as ErrorCode] ?? code;
    setError(retryAfter ? `${msg} ${t.retryAfter.replace('{seconds}', String(retryAfter))}` : msg);
  };

  const withBusy = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const toggleSeat = (seat: Seat) => {
    if (seat.status !== 'free' || me?.activeHold) {
      return;
    }
    if (selected.includes(seat.seatId)) {
      setSelected(selected.filter((s) => s !== seat.seatId));
      return;
    }
    if (selected.length >= 6) {
      return;
    }
    setSelected([...selected, seat.seatId]);
  };

  const onHold = () =>
    withBusy(async () => {
      if (!event || selected.length === 0) {
        return;
      }
      setError('');
      const res = await apiFetch<Hold>(`/events/${event.id}/holds`, email, {
        method: 'POST',
        body: JSON.stringify({ seatIds: selected }),
      });
      if (res.error) {
        showError(res.error.code, res.retryAfter);
        return;
      }
      setSelected([]);
      await refresh();
    });

  const onConfirm = () =>
    withBusy(async () => {
      if (!me?.activeHold) {
        return;
      }
      const res = await apiFetch(`/holds/${me.activeHold.holdId}/confirm`, email, {
        method: 'POST',
        body: '{}',
      });
      if (res.error) {
        showError(res.error.code, res.retryAfter);
        return;
      }
      await refresh();
    });

  const onCancelHold = () =>
    withBusy(async () => {
      if (!me?.activeHold) {
        return;
      }
      await apiFetch(`/holds/${me.activeHold.holdId}`, email, { method: 'DELETE' });
      await refresh();
    });

  const onJoinWaitlist = () =>
    withBusy(async () => {
      if (!event) {
        return;
      }
      setError('');
      const res = await apiFetch(`/events/${event.id}/waitlist`, email, {
        method: 'POST',
        body: JSON.stringify({ section: waitSection, count: waitCount }),
      });
      if (res.error) {
        showError(res.error.code, res.retryAfter);
        return;
      }
      await refresh();
    });

  const enterHall = () => {
    setGateError('');
    const check = validateEmail(email);
    if (check === 'invalid') {
      setGateError(t.emailInvalid);
      return;
    }
    if (check === 'too_long') {
      setGateError(t.emailTooLong);
      return;
    }
    const normalized = normalizeEmail(email);
    localStorage.setItem(STORAGE_EMAIL, normalized);
    localStorage.removeItem('booking-user-name');
    setEmail(normalized);
    setEntered(true);
  };

  if (!entered) {
    return (
      <WelcomeGate
        locale={locale}
        dir={dir}
        t={t}
        email={email}
        emailOk={emailOk}
        gateError={gateError}
        onEmailChange={(value) => {
          setEmail(value);
          setGateError('');
        }}
        onLocaleChange={setLocalePersist}
        onEnter={enterHall}
      />
    );
  }

  return (
    <div className="app" dir={dir}>
      <header className="event-line">
        <strong>{event?.name ?? t.loading}</strong>
        {event ? <span>{formatEventTime(event.startsAt, event.timezone, locale)}</span> : null}
        <div className="event-tools">
          <span className="user-chip seat-id">{email}</span>
          <LanguageToggle locale={locale} label={t.language} onChange={setLocalePersist} />
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setEntered(false);
              setSelected([]);
            }}
          >
            {t.changeEmail}
          </button>
        </div>
      </header>

      {error ? <p className="error">{error}</p> : null}

      <div className="shell">
        <SeatMap
          t={t}
          sections={sections}
          selected={selected}
          holdActive={Boolean(me?.activeHold)}
          onToggle={toggleSeat}
        />
        <BookingSidebar
          t={t}
          me={me}
          sections={event?.sections ?? DEFAULT_SECTIONS}
          waitSection={waitSection}
          waitCount={waitCount}
          countdown={countdown}
          busy={busy}
          onWaitSection={setWaitSection}
          onWaitCount={setWaitCount}
          onConfirm={() => void onConfirm()}
          onCancelHold={() => void onCancelHold()}
          onJoinWaitlist={() => void onJoinWaitlist()}
        />
      </div>

      <SelectionDock
        t={t}
        selected={selected}
        open={selected.length > 0 && !me?.activeHold}
        busy={busy}
        onHold={() => void onHold()}
      />
    </div>
  );
}
