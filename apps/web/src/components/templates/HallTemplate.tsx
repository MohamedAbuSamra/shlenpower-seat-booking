'use client';

import type { ReactNode } from 'react';

type Props = {
  dir: 'rtl' | 'ltr';
  header: ReactNode;
  error?: ReactNode;
  map: ReactNode;
  sidebar: ReactNode;
  dock: ReactNode;
};

export function HallTemplate({ dir, header, error, map, sidebar, dock }: Props) {
  return (
    <div className="app" dir={dir}>
      {header}
      {error}
      <div className="shell">
        {map}
        {sidebar}
      </div>
      {dock}
    </div>
  );
}
