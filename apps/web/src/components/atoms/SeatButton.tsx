'use client';

import type { Seat } from '@shlenpower/contracts';

type Props = {
  seat: Seat;
  selected: boolean;
  disabled: boolean;
  tip?: string | null;
  onToggle: (seat: Seat) => void;
};

export function SeatButton({ seat, selected, disabled, tip, onToggle }: Props) {
  return (
    <span className={tip ? 'seat-wrap has-tip' : 'seat-wrap'}>
      <button
        type="button"
        title={seat.seatId}
        aria-label={seat.seatId}
        disabled={disabled}
        className={`seat ${seat.status} ${selected ? 'selected' : ''}`}
        onClick={() => onToggle(seat)}
      />
      {/* Visible hover label (native title is slow / easy to miss). */}
      <span className="seat-hover-label" aria-hidden="true">
        {seat.seatId}
      </span>
      {tip ? (
        <span className="seat-tip" role="status">
          {tip}
        </span>
      ) : null}
    </span>
  );
}
