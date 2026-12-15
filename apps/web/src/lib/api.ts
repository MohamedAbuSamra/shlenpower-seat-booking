const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';

export async function apiFetch<T>(
  path: string,
  userId: string,
  options: RequestInit = {},
): Promise<{ data?: T; error?: { code: string; message: string; unavailable?: string[] }; status: number; retryAfter?: number }> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-User-Id': userId,
      ...(options.headers as Record<string, string>),
    },
  });
  const retryAfter = res.headers.get('Retry-After');
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) {
    return {
      status: res.status,
      error: json?.error,
      retryAfter: retryAfter ? Number(retryAfter) : undefined,
    };
  }
  return { status: res.status, data: json as T };
}