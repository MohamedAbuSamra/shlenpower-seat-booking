'use client';

import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { TextInput } from '@/components/atoms/TextInput';
import { Field } from '@/components/molecules/Field';
import { publicEnv } from '@/lib/env';
import type { Messages } from '@/lib/i18n';

type Props = {
  t: Messages;
  sections: string[];
  waitSection: string;
  waitCount: number;
  busy: boolean;
  onWaitSection: (section: string) => void;
  onWaitCount: (count: number) => void;
  onJoin: () => void;
};

export function WaitlistForm({
  t,
  sections,
  waitSection,
  waitCount,
  busy,
  onWaitSection,
  onWaitCount,
  onJoin,
}: Props) {
  return (
    <>
      <div className="actions wait-fields">
        <Field id="wait-section" label={t.waitlistSection}>
          <Select
            id="wait-section"
            value={waitSection}
            onChange={(e) => onWaitSection(e.target.value)}
          >
            {sections.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="wait-count" label={t.waitlistCount}>
          <TextInput
            id="wait-count"
            type="number"
            min={1}
            max={publicEnv.maxSeatsPerHold}
            value={waitCount}
            onChange={(e) => onWaitCount(Number(e.target.value))}
          />
        </Field>
      </div>
      <Button variant="primary" disabled={busy} onClick={onJoin}>
        {t.waitlist}
      </Button>
    </>
  );
}
