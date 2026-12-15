'use client';

import type { Seat } from '@shlenpower/contracts';
import { SeatButton } from '@/components/atoms/SeatButton';

type Props = {
  seats: Seat[];
  selected: string[];
  holdActive: boolean;
  limitTipSeatId?: string | null;
  limitTipText?: string;
  onToggle: (seat: Seat) => void;
};

export function SeatRow({
  seats,
  selected,
  holdActive,
  limitTipSeatId,
  limitTipText,
  onToggle,
}: Props) {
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
            tip={
              limitTipSeatId === seat.seatId && limitTipText ? limitTipText : null
            }
            onToggle={onToggle}
          />
        ))}
    </div>
  );
}
