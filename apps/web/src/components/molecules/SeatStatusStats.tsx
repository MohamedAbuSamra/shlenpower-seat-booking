'use client';

import type { WaitlistEntry } from '@shlenpower/contracts';
import type { Messages } from '@/lib/i18n';
import type { SeatStatusCounts } from '@/lib/seats';

type Props = {
  t: Messages;
  counts: SeatStatusCounts;
  selectedCount?: number;
  waitlist?: WaitlistEntry | null;
  className?: string;
};

/** Compact free / held / booked / mine strip (+ optional selected / waitlist). */
export function SeatStatusStats({ t, counts, selectedCount, waitlist, className }: Props) {
  const waitlistTitle = waitlist
    ? t.waitlistPosition
        .replace('{position}', String(waitlist.position))
        .replace('{count}', String(waitlist.count))
        .replace('{status}', waitlist.status)
    : undefined;

  return (
    <ul className={className ? `seat-stats ${className}` : 'seat-stats'} aria-live="polite">
      <li>
        <i className="l-free" aria-hidden="true" />
        <strong>{counts.free}</strong>
        <span>{t.free}</span>
      </li>
      <li>
        <i className="l-held" aria-hidden="true" />
        <strong>{counts.held}</strong>
        <span>{t.held}</span>
      </li>
      <li>
        <i className="l-booked" aria-hidden="true" />
        <strong>{counts.booked}</strong>
        <span>{t.booked}</span>
      </li>
      <li>
        <i className="l-mine" aria-hidden="true" />
        <strong>{counts.mine}</strong>
        <span>{t.mine}</span>
      </li>
      {selectedCount !== undefined && selectedCount > 0 ? (
        <li className="seat-stats__selected">
          <strong>{selectedCount}</strong>
          <span>{t.selected}</span>
        </li>
      ) : null}
      {waitlist ? (
        <li className="seat-stats__waitlist" title={waitlistTitle}>
          <i className="l-waitlist" aria-hidden="true" />
          <strong>#{waitlist.position}</strong>
          <span>
            {t.waitlistStat} · {waitlist.count}
          </span>
        </li>
      ) : null}
    </ul>
  );
}
