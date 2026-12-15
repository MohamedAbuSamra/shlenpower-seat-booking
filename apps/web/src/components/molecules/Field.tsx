'use client';

import type { ReactNode } from 'react';

type Props = {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
};

/** Outlined field: label sits on the control border (one visual block, not a second line). */
export function Field({ id, label, hint, children }: Props) {
  return (
    <div className="field field--outline">
      <div className="field-control">
        {children}
        <label htmlFor={id}>{label}</label>
      </div>
      {hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}
