'use client';

export function ErrorText({ children }: { children: string }) {
  return <p className="error">{children}</p>;
}
