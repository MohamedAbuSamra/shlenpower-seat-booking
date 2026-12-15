'use client';

import type { Messages } from '@/lib/i18n';

export function SeatLegend({ t }: { t: Messages }) {
  return (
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
  );
}
