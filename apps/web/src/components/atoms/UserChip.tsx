'use client';

/** Compact email label for secondary surfaces. */
export function UserChip({ email }: { email: string }) {
  return <span className="user-chip seat-id">{email}</span>;
}
