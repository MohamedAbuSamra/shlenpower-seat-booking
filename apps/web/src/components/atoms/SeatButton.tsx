'use client';

import type { Seat } from '@shlenpower/contracts';

type Props = {
  seat: Seat;
  selected: boolean;
  disabled: boolean;
  onToggle: (seat: Seat) => void;
};

export function SeatButton({ seat, selected, disabled, onToggle }: Props) {
  return (
    <button
      type="button"
      title={seat.seatId}
      aria-label={seat.seatId}
      disabled={disabled}
      className={`seat ${seat.status} ${selected ? 'selected' : ''}`}
      onClick={() => onToggle(seat)}
    />
  );
}
