'use client';

import type { Seat } from '@shlenpower/contracts';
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
                          disabled={seat.status !== 'free' || holdActive}
                          className={`seat ${seat.status} ${selected.includes(seat.seatId) ? 'selected' : ''}`}
                          onClick={() => onToggle(seat)}
                        />
                      ))}
                  </div>
                ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
