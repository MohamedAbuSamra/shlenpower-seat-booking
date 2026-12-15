'use client';

import type { ReactNode } from 'react';

type Props = {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
};

export function Field({ id, label, hint, children }: Props) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}
