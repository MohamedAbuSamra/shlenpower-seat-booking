'use client';

import type { Messages } from '@/lib/i18n';

type Props = {
  t: Messages;
  selected: string[];
  open: boolean;
  busy: boolean;
  onHold: () => void;
};

export function SelectionDock({ t, selected, open, busy, onHold }: Props) {
  return (
    <div className={`dock ${open ? 'open' : ''}`}>
      <div>
        <div className="dock-count">
          {selected.length} {t.selected}
        </div>
        <div className="seat-id">{selected.join(', ')}</div>
      </div>
      <button
        type="button"
        className="btn btn-brass"
        disabled={busy || selected.length === 0}
        onClick={onHold}
      >
        {t.hold}
      </button>
    </div>
  );
}
