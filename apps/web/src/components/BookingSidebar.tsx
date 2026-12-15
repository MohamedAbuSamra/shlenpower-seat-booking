'use client';

import type { Me } from '@shlenpower/contracts';
import type { Messages } from '@/lib/i18n';

type Props = {
  t: Messages;
  me: Me | null;
  sections: string[];
  waitSection: string;
  waitCount: number;
  countdown: string;
  busy: boolean;
  onWaitSection: (section: string) => void;
  onWaitCount: (count: number) => void;
  onConfirm: () => void;
  onCancelHold: () => void;
  onJoinWaitlist: () => void;
};

export function BookingSidebar({
  t,
  me,
  sections,
  waitSection,
  waitCount,
  countdown,
  busy,
  onWaitSection,
  onWaitCount,
  onConfirm,
  onCancelHold,
  onJoinWaitlist,
}: Props) {
  return (
    <aside className="side">
      {me?.activeHold ? (
        <div className="hold-banner">
          <div>
            <div className="hold-label">{t.expiresIn}</div>
            <div className="countdown">{countdown}</div>
            {me.activeHold.fromWaitlist ? <p>{t.waitlistOffer}</p> : null}
            <p className="seat-id">{me.activeHold.seatIds.join(', ')}</p>
          </div>
          <div className="actions">
            <button type="button" className="btn btn-brass" disabled={busy} onClick={onConfirm}>
              {t.confirm}
            </button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={onCancelHold}>
              {t.cancel}
            </button>
          </div>
        </div>
      ) : null}

      <div className="panel">
        <h3>{t.waitlist}</h3>
        <div className="actions wait-fields">
          <div className="field">
            <label htmlFor="wait-section">{t.waitlistSection}</label>
            <select
              id="wait-section"
              value={waitSection}
              onChange={(e) => onWaitSection(e.target.value)}
            >
              {sections.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="wait-count">{t.waitlistCount}</label>
            <input
              id="wait-count"
              type="number"
              min={1}
              max={6}
              value={waitCount}
              onChange={(e) => onWaitCount(Number(e.target.value))}
            />
          </div>
        </div>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={onJoinWaitlist}>
          {t.waitlist}
        </button>
        {me?.waitlist?.length ? (
          <ul className="list-block">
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
  );
}
