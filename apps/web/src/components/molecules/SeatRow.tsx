'use client';

import type { Seat } from '@shlenpower/contracts';
import { SeatButton } from '@/components/atoms/SeatButton';

type Props = {
  seats: Seat[];
  selected: string[];
  holdActive: boolean;
  onToggle: (seat: Seat) => void;
};

export function SeatRow({ seats, selected, holdActive, onToggle }: Props) {
  return (
    <div className="seat-row">
      {seats
        .slice()
        .sort((a, b) => a.number - b.number)
        .map((seat) => (
          <SeatButton
            key={seat.seatId}
            seat={seat}
            selected={selected.includes(seat.seatId)}
            disabled={seat.status !== 'free' || holdActive}
            onToggle={onToggle}
          />
        ))}
    </div>
  );
}
