'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ErrorCode, EventInfo, Hold, Me, Seat } from '@shlenpower/contracts';
import { apiFetch } from '@/lib/api';
import { Locale, messages, normalizeEmail, validateEmail } from '@/lib/i18n';

const STORAGE_EMAIL = 'booking-user-email';
const STORAGE_LOCALE = 'booking-locale';

function formatEventTime(startsAt: string, eventTz: string, locale: Locale): string {
  const d = new Date(startsAt);
  const viewer = Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
  const inEvent = new Intl.DateTimeFormat('en', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: eventTz,
  }).format(d);
  return `${viewer} (${eventTz} ${inEvent})`;
}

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

  useEffect(() => {
    const storedEmail =
      localStorage.getItem(STORAGE_EMAIL) ?? localStorage.getItem('booking-user-name') ?? '';
    if (storedEmail.includes('@') && validateEmail(storedEmail) === 'ok') {
      const normalized = normalizeEmail(storedEmail);
      setEmail(normalized);
      setEntered(true);
    } else if (storedEmail) {
      // Old name-based identity — ask for email instead.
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
    const tick = () => {
      const ms = new Date(hold.expiresAt).getTime() - Date.now();
      if (ms <= 0) {
        setCountdown('0:00');
        return;
      }
      const m = Math.floor(ms / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setCountdown(`${m}:${s.toString().padStart(2, '0')}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [me?.activeHold]);

  const sections = useMemo(() => {
    const map = new Map<string, Map<number, Seat[]>>();
    for (const seat of seats) {
      if (!map.has(seat.section)) {
        map.set(seat.section, new Map());
      }
      const rows = map.get(seat.section)!;
      if (!rows.has(seat.row)) {
        rows.set(seat.row, []);
      }
      rows.get(seat.row)!.push(seat);
    }
    return map;
  }, [seats]);

  const showError = (code: string, retryAfter?: number) => {
    const msg = t.errors[code as ErrorCode] ?? code;
    setError(retryAfter ? `${msg} ${t.retryAfter.replace('{seconds}', String(retryAfter))}` : msg);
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

  const onHold = async () => {
    if (!event || selected.length === 0) {
      return;
    }
    setError('');
    setBusy(true);
    const res = await apiFetch<Hold>(`/events/${event.id}/holds`, email, {
      method: 'POST',
      body: JSON.stringify({ seatIds: selected }),
    });
    setBusy(false);
    if (res.error) {
      showError(res.error.code, res.retryAfter);
      return;
    }
    setSelected([]);
    await refresh();
  };

  const onConfirm = async () => {
    if (!me?.activeHold) {
      return;
    }
    setBusy(true);
    const res = await apiFetch(`/holds/${me.activeHold.holdId}/confirm`, email, {
      method: 'POST',
      body: '{}',
    });
    setBusy(false);
    if (res.error) {
      showError(res.error.code, res.retryAfter);
      return;
    }
    await refresh();
  };

  const onCancelHold = async () => {
    if (!me?.activeHold) {
      return;
    }
    setBusy(true);
    await apiFetch(`/holds/${me.activeHold.holdId}`, email, { method: 'DELETE' });
    setBusy(false);
    await refresh();
  };

  const onJoinWaitlist = async () => {
    if (!event) {
      return;
    }
    setError('');
    setBusy(true);
    const res = await apiFetch(`/events/${event.id}/waitlist`, email, {
      method: 'POST',
      body: JSON.stringify({ section: waitSection, count: waitCount }),
    });
    setBusy(false);
    if (res.error) {
      showError(res.error.code, res.retryAfter);
      return;
    }
    await refresh();
  };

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

  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const emailOk = validateEmail(email) === 'ok';

  if (!entered) {
    return (
      <div className="app" dir={dir}>
        <section className="hero">
          <div className="lang-toggle" aria-label={t.language}>
            <button
              type="button"
              className={locale === 'en' ? 'active' : ''}
              onClick={() => {
                setLocale('en');
                localStorage.setItem(STORAGE_LOCALE, 'en');
              }}
            >
              EN
            </button>
            <button
              type="button"
              className={locale === 'ar' ? 'active' : ''}
              onClick={() => {
                setLocale('ar');
                localStorage.setItem(STORAGE_LOCALE, 'ar');
              }}
            >
              ع
            </button>
          </div>
          <h1 className="brand">
            {t.brand}
            <span>{t.brandLine}</span>
          </h1>
          <p className="hero-copy">{t.tagline}</p>
          <div className="hero-actions">
            <div className="field" style={{ minWidth: 'min(100%, 280px)' }}>
              <label htmlFor="user-email">{t.yourEmail}</label>
              <input
                id="user-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                dir="ltr"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setGateError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    enterHall();
                  }
                }}
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>{t.emailHint}</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={enterHall} disabled={!emailOk}>
              {t.enter}
            </button>
          </div>
          {gateError ? <p className="error">{gateError}</p> : null}
        </section>
      </div>
    );
  }

  return (
    <div className="app" dir={dir}>
      <header className="event-line">
        <strong>{event?.name ?? t.loading}</strong>
        {event ? <span>{formatEventTime(event.startsAt, event.timezone, locale)}</span> : null}
        <div style={{ marginInlineStart: 'auto', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span className="seat-id" style={{ color: 'var(--ink-soft)', fontSize: '0.9rem' }}>
            {email}
          </span>
          <div className="lang-toggle" aria-label={t.language}>
            <button
              type="button"
              className={locale === 'en' ? 'active' : ''}
              onClick={() => {
                setLocale('en');
                localStorage.setItem(STORAGE_LOCALE, 'en');
              }}
            >
              EN
            </button>
            <button
              type="button"
              className={locale === 'ar' ? 'active' : ''}
              onClick={() => {
                setLocale('ar');
                localStorage.setItem(STORAGE_LOCALE, 'ar');
              }}
            >
              ع
            </button>
          </div>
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
        <section className="map-panel">
          <div className="map-head">
            <h2>{t.seatMap}</h2>
            <div className="legend">
              <span>
                <i className="l-free" />
                {t.free}
              </span>
              <span>
                <i className="l-held" />
                {t.held}
              </span>
              <span>
                <i className="l-booked" />
                {t.booked}
              </span>
              <span>
                <i className="l-mine" />
                {t.mine}
              </span>
            </div>
          </div>
          <div className="stage">
            <div className="stage-label">{t.stage}</div>
            <div className="sections">
              {Array.from(sections.entries()).map(([section, rows]) => (
                <div key={section} className="section-block">
                  <h3>{section}</h3>
                  {Array.from(rows.entries())
                    .sort((a, b) => a[0] - b[0])
                    .map(([row, rowSeats]) => (
                      <div key={row} className="seat-row">
                        {rowSeats
                          .sort((a, b) => a.number - b.number)
                          .map((seat) => (
                            <button
                              key={seat.seatId}
                              type="button"
                              title={seat.seatId}
                              aria-label={seat.seatId}
                              disabled={seat.status !== 'free' || Boolean(me?.activeHold)}
                              className={`seat ${seat.status} ${selected.includes(seat.seatId) ? 'selected' : ''}`}
                              onClick={() => toggleSeat(seat)}
                            />
                          ))}
                      </div>
                    ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="side">
          {me?.activeHold ? (
            <div className="hold-banner">
              <div>
                <div style={{ fontSize: '0.8rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  {t.expiresIn}
                </div>
                <div className="countdown">{countdown}</div>
                {me.activeHold.fromWaitlist ? <p>{t.waitlistOffer}</p> : null}
                <p className="seat-id">{me.activeHold.seatIds.join(', ')}</p>
              </div>
              <div className="actions">
                <button type="button" className="btn btn-brass" disabled={busy} onClick={() => void onConfirm()}>
                  {t.confirm}
                </button>
                <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void onCancelHold()}>
                  {t.cancel}
                </button>
              </div>
            </div>
          ) : null}

          <div className="panel">
            <h3>{t.waitlist}</h3>
            <div className="actions" style={{ marginBottom: '0.75rem' }}>
              <div className="field" style={{ minWidth: 90 }}>
                <label htmlFor="wait-section">{t.waitlistSection}</label>
                <select id="wait-section" value={waitSection} onChange={(e) => setWaitSection(e.target.value)}>
                  {(event?.sections ?? ['A', 'B', 'C', 'D', 'E']).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ minWidth: 90 }}>
                <label htmlFor="wait-count">{t.waitlistCount}</label>
                <input
                  id="wait-count"
                  type="number"
                  min={1}
                  max={6}
                  value={waitCount}
                  onChange={(e) => setWaitCount(Number(e.target.value))}
                />
              </div>
            </div>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void onJoinWaitlist()}>
              {t.waitlist}
            </button>
            {me?.waitlist?.length ? (
              <ul style={{ marginTop: '0.85rem' }}>
                {me.waitlist.map((w) => (
                  <li key={w.entryId}>
                    {w.section}: {w.count} — {t.yourPosition} {w.position} ({w.status})
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {me?.bookings?.length ? (
            <div className="panel">
              <h3>{t.bookings}</h3>
              <ul>
                {me.bookings.map((b) => (
                  <li key={b.bookingId} className="seat-id">
                    {b.seatIds.join(', ')}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>

      <div className={`dock ${selected.length > 0 && !me?.activeHold ? 'open' : ''}`}>
        <div>
          <div style={{ fontWeight: 650 }}>
            {selected.length} {t.selected}
          </div>
          <div className="seat-id">{selected.join(', ')}</div>
        </div>
        <button type="button" className="btn btn-brass" disabled={busy || selected.length === 0} onClick={() => void onHold()}>
          {t.hold}
        </button>
      </div>
    </div>
  );
}
