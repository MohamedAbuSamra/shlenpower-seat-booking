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
    <div className="app app--hall" dir={dir}>
      <div className="hall-top">
        {header}
        {error}
      </div>
      <div className="shell">
        {map}
        {sidebar}
      </div>
      {dock}
    </div>
  );
}
