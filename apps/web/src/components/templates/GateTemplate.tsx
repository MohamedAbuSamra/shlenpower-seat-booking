'use client';

import type { ReactNode } from 'react';

export function GateTemplate({
  dir,
  children,
}: {
  dir: 'rtl' | 'ltr';
  children: ReactNode;
}) {
  return (
    <div className="app" dir={dir}>
      {children}
    </div>
  );
}
