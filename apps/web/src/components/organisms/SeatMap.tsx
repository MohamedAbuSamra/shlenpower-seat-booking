'use client';

import type { Seat } from '@shlenpower/contracts';
import { SeatLegend } from '@/components/molecules/SeatLegend';
import { SeatRow } from '@/components/molecules/SeatRow';
import type { Messages } from '@/lib/i18n';
import type { SeatSectionMap } from '@/lib/seats';

type Props = {
  t: Messages;
  sections: SeatSectionMap;
  selected: string[];
  holdActive: boolean;
  onToggle: (seat: Seat) => void;
};

export function SeatMap({ t, sections, selected, holdActive, onToggle }: Props) {
  return (
    <section className="map-panel">
      <div className="map-head">
        <h2>{t.seatMap}</h2>
        <SeatLegend t={t} />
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
                  <SeatRow
                    key={row}
                    seats={rowSeats}
                    selected={selected}
                    holdActive={holdActive}
                    onToggle={onToggle}
                  />
                ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
