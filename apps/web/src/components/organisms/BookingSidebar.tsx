'use client';

import type { Me } from '@shlenpower/contracts';
import { Button } from '@/components/atoms/Button';
import { WaitlistForm } from '@/components/molecules/WaitlistForm';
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
            <Button variant="brass" disabled={busy} onClick={onConfirm}>
              {t.confirm}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={onCancelHold}>
              {t.cancel}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="panel">
        <h3>{t.waitlist}</h3>
        <WaitlistForm
          t={t}
          sections={sections}
          waitSection={waitSection}
          waitCount={waitCount}
          busy={busy}
          onWaitSection={onWaitSection}
          onWaitCount={onWaitCount}
          onJoin={onJoinWaitlist}
        />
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
