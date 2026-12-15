'use client';

import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import type { Seat, WaitlistEntry } from '@shlenpower/contracts';
import { SeatLegend } from '@/components/molecules/SeatLegend';
import { SeatRow } from '@/components/molecules/SeatRow';
import { SeatStatusStats } from '@/components/molecules/SeatStatusStats';
import type { Messages } from '@/lib/i18n';
import { countSeatStatuses, type SeatSectionMap } from '@/lib/seats';

type Props = {
  t: Messages;
  sections: SeatSectionMap;
  selected: string[];
  holdActive: boolean;
  activeSection: string;
  sectionWaitlist: WaitlistEntry | null;
  limitTipSeatId?: string | null;
  onSectionChange: (section: string) => void;
  onToggle: (seat: Seat) => void;
};

function Chevron({ dir }: { dir: 'prev' | 'next' }) {
  return (
    <svg className="hall-slider__chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {dir === 'prev' ? (
        <path
          d="M14.5 5.5 8 12l6.5 6.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M9.5 5.5 16 12l-6.5 6.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

/** One hall/section per screen — slides sync waitlist section. */
export function SeatMap({
  t,
  sections,
  selected,
  holdActive,
  activeSection,
  sectionWaitlist,
  limitTipSeatId = null,
  onSectionChange,
  onToggle,
}: Props) {
  const entries = useMemo(
    () => Array.from(sections.entries()).sort(([a], [b]) => a.localeCompare(b)),
    [sections],
  );
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    if (entries.length === 0) {
      setIndex(0);
      return;
    }
    const matched = entries.findIndex(([name]) => name === activeSection);
    if (matched >= 0) {
      setIndex(matched);
      return;
    }
    setIndex(0);
    onSectionChange(entries[0][0]);
  }, [activeSection, entries, onSectionChange]);

  const goTo = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= entries.length) {
      return;
    }
    const name = entries[nextIndex]?.[0];
    if (!name) {
      return;
    }
    setIndex(nextIndex);
    if (name !== activeSection) {
      onSectionChange(name);
    }
  };

  const active = entries[index];
  const canPrev = index > 0;
  const canNext = index < entries.length - 1;

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchX.current;
    touchX.current = null;
    const end = event.changedTouches[0]?.clientX;
    if (start === null || end === undefined) {
      return;
    }
    const delta = end - start;
    if (Math.abs(delta) < 48) {
      return;
    }
    const rtl = document.documentElement.getAttribute('dir') === 'rtl';
    if (rtl ? delta > 0 : delta < 0) {
      goTo(index + 1);
    } else {
      goTo(index - 1);
    }
  };

  const sectionSeats = useMemo(() => {
    if (!active) {
      return [] as Seat[];
    }
    const seats: Seat[] = [];
    for (const rowSeats of active[1].values()) {
      seats.push(...rowSeats);
    }
    return seats;
  }, [active]);

  const sectionCounts = useMemo(() => countSeatStatuses(sectionSeats), [sectionSeats]);

  const sectionSelectedCount = useMemo(() => {
    if (sectionSeats.length === 0 || selected.length === 0) {
      return 0;
    }
    const ids = new Set(sectionSeats.map((seat) => seat.seatId));
    return selected.filter((id) => ids.has(id)).length;
  }, [sectionSeats, selected]);

  return (
    <section className="map-panel" aria-label={t.seatMap}>
      <div className="stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="stage-head">
          <div className="stage-label">{t.stage}</div>
          <SeatLegend t={t} />
        </div>

        <div className="hall-slider">
          <button
            type="button"
            className="hall-slider__nav"
            onClick={() => goTo(index - 1)}
            disabled={!canPrev}
            aria-label={t.prevSection}
          >
            <Chevron dir="prev" />
          </button>

          <div className="hall-slider__frame" aria-live="polite">
            {active ? (
              <div className="section-block" key={active[0]}>
                <div className="section-block__head">
                  <h3>
                    {t.section} {active[0]}
                  </h3>
                  <p className="section-block__count">
                    {t.sectionOf
                      .replace('{current}', String(index + 1))
                      .replace('{total}', String(entries.length))}
                  </p>
                </div>
                <div className="section-block__stats" role="status">
                  <p className="section-block__stats-label">{t.sectionTotals}</p>
                  <SeatStatusStats
                    t={t}
                    counts={sectionCounts}
                    selectedCount={sectionSelectedCount}
                    waitlist={sectionWaitlist}
                  />
                </div>
                {Array.from(active[1].entries())
                  .sort((a, b) => a[0] - b[0])
                  .map(([row, rowSeats]) => (
                    <SeatRow
                      key={row}
                      seats={rowSeats}
                      selected={selected}
                      holdActive={holdActive}
                      limitTipSeatId={limitTipSeatId}
                      limitTipText={t.maxHoldReached}
                      onToggle={onToggle}
                    />
                  ))}
              </div>
            ) : (
              <p className="hall-slider__empty">{t.loading}</p>
            )}
          </div>

          <button
            type="button"
            className="hall-slider__nav"
            onClick={() => goTo(index + 1)}
            disabled={!canNext}
            aria-label={t.nextSection}
          >
            <Chevron dir="next" />
          </button>
        </div>

        {entries.length > 1 ? (
          <div className="hall-slider__dots" role="tablist" aria-label={t.seatMap}>
            {entries.map(([name], i) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={i === index}
                className={i === index ? 'hall-slider__dot is-active' : 'hall-slider__dot'}
                onClick={() => goTo(i)}
              >
                {name}
              </button>
            ))}
          </div>
        ) : null}

        <p className="stage-cue" title={t.maxHoldHint}>
          {selected.length > 0
            ? t.selectedOfMax.replace('{count}', String(selected.length))
            : t.pickSeats}
        </p>
      </div>
    </section>
  );
}
