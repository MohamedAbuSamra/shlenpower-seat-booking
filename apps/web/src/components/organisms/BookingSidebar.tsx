'use client';

import type { Me, WaitlistEntry } from '@shlenpower/contracts';
import { Button } from '@/components/atoms/Button';
import { WaitlistForm } from '@/components/molecules/WaitlistForm';
import type { Messages } from '@/lib/i18n';

type Props = {
  t: Messages;
  email: string;
  me: Me | null;
  waitSection: string;
  waitCount: number;
  countdown: string;
  busy: boolean;
  onWaitCount: (count: number) => void;
  onConfirm: () => void;
  onCancelHold: () => void;
  onJoinWaitlist: () => void;
  onCancelWaitlist: (entryId: string) => void;
};

function WaitlistRow({
  t,
  entry,
  current,
  busy,
  onLeave,
}: {
  t: Messages;
  entry: WaitlistEntry;
  current: boolean;
  busy: boolean;
  onLeave: () => void;
}) {
  return (
    <li className={current ? 'waitlist-row is-current' : 'waitlist-row'}>
      <div className="waitlist-row__main">
        <span className="waitlist-row__section seat-id">{entry.section}</span>
        <span className="waitlist-row__meta">
          {t.seatsShort.replace('{count}', String(entry.count))}
          <span aria-hidden="true"> · </span>
          {t.positionShort.replace('{position}', String(entry.position))}
          <span aria-hidden="true"> · </span>
          {entry.status}
        </span>
      </div>
      <button
        type="button"
        className="waitlist-row__leave"
        disabled={busy}
        onClick={onLeave}
        aria-label={`${t.cancelWaitlist} ${entry.section}`}
      >
        {t.leaveShort}
      </button>
    </li>
  );
}

/**
 * One waitlist panel for all sections — no duplicate cards.
 * Hold still takes over as the sole primary action.
 */
export function BookingSidebar({
  t,
  email,
  me,
  waitSection,
  waitCount,
  countdown,
  busy,
  onWaitCount,
  onConfirm,
  onCancelHold,
  onJoinWaitlist,
  onCancelWaitlist,
}: Props) {
  const hasHold = Boolean(me?.activeHold);
  const hasBookings = Boolean(me?.bookings?.length);
  const waitlist = me?.waitlist ?? [];
  const sectionEntry = waitlist.find((entry) => entry.section === waitSection) ?? null;
  const otherEntries = waitlist.filter((entry) => entry.section !== waitSection);
  const orderedEntries = sectionEntry ? [sectionEntry, ...otherEntries] : waitlist;

  return (
    <aside className="side">
      <div className="panel panel--account">
        <p className="panel__eyebrow">{t.yourEmail}</p>
        <p className="side-email seat-id" title={email}>
          {email}
        </p>
      </div>

      {hasHold ? (
        <div className="panel panel--focus">
          <p className="panel__eyebrow">{t.expiresIn}</p>
          <p className="countdown">{countdown}</p>
          {me?.activeHold?.fromWaitlist ? <p className="panel__note">{t.waitlistOffer}</p> : null}
          <p className="seat-id panel__seats">{me?.activeHold?.seatIds.join(', ')}</p>
          <div className="actions">
            <Button variant="primary" disabled={busy} onClick={onConfirm}>
              {t.confirm}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={onCancelHold}>
              {t.cancel}
            </Button>
          </div>
          <p className="panel__hint">{t.waitlistAfterHold}</p>
        </div>
      ) : (
        <div className={sectionEntry ? 'panel panel--focus' : 'panel'}>
          <h3>{t.waitlistStat}</h3>

          {sectionEntry ? (
            <p className="panel__note">{t.waitlistAlreadyJoined}</p>
          ) : (
            <WaitlistForm
              t={t}
              waitSection={waitSection}
              waitCount={waitCount}
              busy={busy}
              onWaitCount={onWaitCount}
              onJoin={onJoinWaitlist}
            />
          )}

          {orderedEntries.length > 0 ? (
            <ul className="waitlist-rows" aria-label={t.waitlistStat}>
              {orderedEntries.map((entry) => (
                <WaitlistRow
                  key={entry.entryId}
                  t={t}
                  entry={entry}
                  current={entry.section === waitSection}
                  busy={busy}
                  onLeave={() => onCancelWaitlist(entry.entryId)}
                />
              ))}
            </ul>
          ) : null}
        </div>
      )}

      {hasHold && waitlist.length > 0 ? (
        <div className="panel panel--quiet">
          <h3>{t.waitlistStat}</h3>
          <ul className="waitlist-rows" aria-label={t.waitlistStat}>
            {waitlist.map((entry) => (
              <WaitlistRow
                key={entry.entryId}
                t={t}
                entry={entry}
                current={entry.section === waitSection}
                busy={busy}
                onLeave={() => onCancelWaitlist(entry.entryId)}
              />
            ))}
          </ul>
        </div>
      ) : null}

      {hasBookings ? (
        <div className="panel panel--quiet">
          <h3>{t.bookings}</h3>
          <ul>
            {me?.bookings?.map((b) => (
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
