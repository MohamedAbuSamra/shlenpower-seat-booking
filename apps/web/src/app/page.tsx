'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { readStoredEmail } from '@/lib/session';

/** Route entry — send visitors to /gate or /hall based on session. */
export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(readStoredEmail() ? '/hall' : '/gate');
  }, [router]);

  return null;
}
