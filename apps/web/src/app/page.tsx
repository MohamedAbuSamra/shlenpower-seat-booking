'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Locale, messages } from '@/lib/i18n';

type Seat = {
  seatId: string;
  section: string;
  row: number;
  number: number;
  status: 'free' | 'held' | 'booked' | 'mine';
};

type EventInfo = {
  id: string;
  name: string;
  startsAt: string;
  timezone: string;
  sections: string[];
};

type Me = {
  activeHold: {
    holdId: string;
    seatIds: string[];
    expiresAt: string;
    fromWaitlist: boolean;
  } | null;
  bookings: { bookingId: string; seatIds: string[] }[];
  waitlist: { entryId: string; section: string; count: number; status: string; position: number }[];
};

const STORAGE_USER = 'booking-user-name';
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
  const [locale, setLocale] = useState<Locale>('en');
  const [userName, setUserName] = useState('');
  const [event, setEvent] = useState<EventInfo | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [waitSection, setWaitSection] = useState('A');
  const [waitCount, setWaitCount] = useState(2);
  const [countdown, setCountdown] = useState('');
  const t = messages[locale];

  useEffect(() => {
    setUserName(localStorage.getItem(STORAGE_USER) ?? '');
    const stored = localStorage.getItem(STORAGE_LOCALE) as Locale | null;
    if (stored === 'ar' || stored === 'en') {
      setLocale(stored);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!userName) {
      return;
    }
    const ev = await apiFetch<EventInfo>('/events/current', userName);
    if (ev.data) {
      setEvent(ev.data);
      const seatRes = await apiFetch<Seat[]>(`/events/${ev.data.id}/seats`, userName);
      if (seatRes.data) {
        setSeats(seatRes.data);
      }
    }
    const meRes = await apiFetch<Me>('/me', userName);
    if (meRes.data) {
      setMe(meRes.data);
    }
  }, [userName]);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, 1500);
    return () => clearInterval(timer);
  }, [refresh]);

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
    const msg = t.errors[code as keyof typeof t.errors] ?? code;
    setError(retryAfter ? `${msg} ${t.retryAfter.replace('{seconds}', String(retryAfter))}` : msg);
  };

  const toggleSeat = (seat: Seat) => {
    if (seat.status !== 'free') {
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
    const res = await apiFetch<{ holdId: string }>(`/events/${event.id}/holds`, userName, {
      method: 'POST',
      body: JSON.stringify({ seatIds: selected }),
    });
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
    const res = await apiFetch(`/holds/${me.activeHold.holdId}/confirm`, userName, {
      method: 'POST',
      body: '{}',
    });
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
    await apiFetch(`/holds/${me.activeHold.holdId}`, userName, { method: 'DELETE' });
    await refresh();
  };

  const onJoinWaitlist = async () => {
    if (!event) {
      return;
    }
    const res = await apiFetch(`/events/${event.id}/waitlist`, userName, {
      method: 'POST',
      body: JSON.stringify({ section: waitSection, count: waitCount }),
    });
    if (res.error) {
      showError(res.error.code, res.retryAfter);
      return;
    }
    await refresh();
  };

  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <div className="app" dir={dir}>
      <h1>{t.title}</h1>
      <div className="card row">
        <label>
          {t.yourName}{' '}
          <input
            value={userName}
            onChange={(e) => {
              setUserName(e.target.value);
              localStorage.setItem(STORAGE_USER, e.target.value);
            }}
          />
        </label>
        <label>
          {t.language}{' '}
          <select
            value={locale}
            onChange={(e) => {
              const v = e.target.value as Locale;
              setLocale(v);
              localStorage.setItem(STORAGE_LOCALE, v);
            }}
          >
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </select>
        </label>
      </div>
      {error ? <p className="error">{error}</p> : null}
      {event ? (
        <div className="card">
          <h2>{t.event}</h2>
          <p>
            <strong>{event.name}</strong> — {formatEventTime(event.startsAt, event.timezone, locale)}
          </p>
        </div>
      ) : (
        <p>{t.loading}</p>
      )}
      {me?.activeHold ? (
        <div className="card">
          <p>
            {t.expiresIn}: {countdown}
            {me.activeHold.fromWaitlist ? ` — ${t.waitlistOffer}` : ''}
          </p>
          <p className="seat-id">{me.activeHold.seatIds.join(', ')}</p>
          <div className="row">
            <button type="button" onClick={() => void onConfirm()}>
              {t.confirm}
            </button>
            <button type="button" className="secondary" onClick={() => void onCancelHold()}>
              {t.cancel}
            </button>
          </div>
        </div>
      ) : null}
      <div className="card">
        <h2>{t.seatMap}</h2>
        <div className="legend">
          <span>{t.free}</span>
          <span>{t.held}</span>
          <span>{t.booked}</span>
          <span>{t.mine}</span>
        </div>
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
                          className={`seat ${seat.status} ${selected.includes(seat.seatId) ? 'selected' : ''}`}
                          onClick={() => toggleSeat(seat)}
                        />
                      ))}
                  </div>
                ))}
            </div>
          ))}
        </div>
        <button type="button" onClick={() => void onHold()} disabled={selected.length === 0}>
          {t.hold} ({selected.length})
        </button>
      </div>
      <div className="card row">
        <label>
          {t.waitlistSection}{' '}
          <select value={waitSection} onChange={(e) => setWaitSection(e.target.value)}>
            {(event?.sections ?? ['A', 'B', 'C', 'D', 'E']).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.waitlistCount}{' '}
          <input
            type="number"
            min={1}
            max={6}
            value={waitCount}
            onChange={(e) => setWaitCount(Number(e.target.value))}
          />
        </label>
        <button type="button" onClick={() => void onJoinWaitlist()}>
          {t.waitlist}
        </button>
      </div>
      {me?.waitlist?.length ? (
        <div className="card">
          <h3>{t.waitlist}</h3>
          <ul>
            {me.waitlist.map((w) => (
              <li key={w.entryId}>
                {w.section}: {w.count} — {t.yourPosition} {w.position} ({w.status})
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {me?.bookings?.length ? (
        <div className="card">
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
    </div>
  );
}