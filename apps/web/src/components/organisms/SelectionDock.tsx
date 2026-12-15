'use client';

import { Button } from '@/components/atoms/Button';
import type { Messages } from '@/lib/i18n';

type Props = {
  t: Messages;
  selected: string[];
  open: boolean;
  busy: boolean;
  onHold: () => void;
  onClear: () => void;
  onRemove: (seatId: string) => void;
};

function RemoveIcon() {
  return (
    <svg className="dock__seat-icon" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path
        d="M3 3l6 6M9 3L3 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SelectionDock({ t, selected, open, busy, onHold, onClear, onRemove }: Props) {
  return (
    <div
      className={`dock ${open ? 'open' : ''}`}
      role="region"
      aria-label={t.selected}
      title={t.maxHoldHint}
    >
      <div className="dock__info">
        <p className="dock-count">
          {t.selectedOfMax.replace('{count}', String(selected.length))}
        </p>
        <ul className="dock__seats">
          {selected.map((seatId) => (
            <li key={seatId}>
              <button
                type="button"
                className="dock__seat seat-id"
                disabled={busy}
                onClick={() => onRemove(seatId)}
                aria-label={t.removeSeat.replace('{seat}', seatId)}
                title={t.removeSeat.replace('{seat}', seatId)}
              >
                <span className="dock__seat-id">{seatId}</span>
                <RemoveIcon />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="dock__divider" aria-hidden="true" />

      <div className="dock__actions">
        <Button
          variant="ghost"
          className="dock__clear"
          disabled={busy || selected.length === 0}
          onClick={onClear}
        >
          {t.clearSelection}
        </Button>
        <Button
          variant="primary"
          className="dock__hold"
          disabled={busy || selected.length === 0}
          onClick={onHold}
        >
          {t.hold}
        </Button>
      </div>
    </div>
  );
}
