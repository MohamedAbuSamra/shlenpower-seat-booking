'use client';

import { SeatStatusStats } from '@/components/molecules/SeatStatusStats';
import type { Messages } from '@/lib/i18n';
import type { SeatStatusCounts } from '@/lib/seats';

type Props = {
  t: Messages;
  counts: SeatStatusCounts;
  hallCount: number;
};

/** Event-wide totals across all halls/sections. */
export function HallInsight({ t, counts, hallCount }: Props) {
  return (
    <div className="hall-insight" role="status" aria-live="polite">
      <div className="hall-insight__row">
        <p className="hall-insight__label">
          {t.hallTotals.replace('{count}', String(hallCount))}
        </p>
        <SeatStatusStats t={t} counts={counts} />
      </div>
    </div>
  );
}
