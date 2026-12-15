'use client';

export function UserChip({ email }: { email: string }) {
  return <span className="user-chip seat-id">{email}</span>;
}
