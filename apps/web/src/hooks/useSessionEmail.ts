'use client';

import { useEffect, useState } from 'react';
import {
  clearStoredEmail,
  readStoredEmail,
  writeStoredEmail,
} from '@/lib/session';

export function useSessionEmail() {
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setEmail(readStoredEmail());
    setReady(true);
  }, []);

  const enter = (raw: string) => {
    const normalized = writeStoredEmail(raw);
    setEmail(normalized);
    return normalized;
  };

  const leave = () => {
    clearStoredEmail();
    setEmail(null);
  };

  return { email, ready, enter, leave, setEmail };
}
