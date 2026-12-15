'use client';

import { Button } from '@/components/atoms/Button';
import { TextInput } from '@/components/atoms/TextInput';
import { Field } from '@/components/molecules/Field';
import { publicEnv } from '@/lib/env';
import type { Messages } from '@/lib/i18n';

type Props = {
  t: Messages;
  waitSection: string;
  waitCount: number;
  busy: boolean;
  onWaitCount: (count: number) => void;
  onJoin: () => void;
};

/** Section comes from the hall slider — only seats-needed is editable here. */
export function WaitlistForm({
  t,
  waitSection,
  waitCount,
  busy,
  onWaitCount,
  onJoin,
}: Props) {
  return (
    <>
      <p className="waitlist-section">
        <span className="waitlist-section__label">{t.waitlistSection}</span>
        <span className="waitlist-section__value">{waitSection}</span>
      </p>
      <div className="wait-fields">
        <Field id="wait-count" label={t.waitlistCount}>
          <TextInput
            id="wait-count"
            type="number"
            min={1}
            max={publicEnv.maxSeatsPerHold}
            value={waitCount}
            onChange={(e) => {
              const next = Number(e.target.value);
              if (!Number.isFinite(next)) {
                return;
              }
              const clamped = Math.min(
                publicEnv.maxSeatsPerHold,
                Math.max(1, Math.floor(next)),
              );
              onWaitCount(clamped);
            }}
          />
        </Field>
      </div>
      <Button variant="primary" disabled={busy} onClick={onJoin}>
        {t.waitlist}
      </Button>
    </>
  );
}
