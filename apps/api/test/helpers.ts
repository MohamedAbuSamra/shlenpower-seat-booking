import { env } from '../src/config/env';

const API = env.apiBaseUrl;

export async function api(
  path: string,
  options: RequestInit & { userId: string; idempotencyKey?: string } = { userId: 'test' },
): Promise<{ status: number; body: unknown; headers: Headers }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-User-Id': options.userId,
  };
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string>) },
  });
  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  return { status: res.status, body, headers: res.headers };
}

export async function getEventId(): Promise<string> {
  const res = await api('/events/current', { userId: 'seed-reader' });
  if (res.status !== 200 || !res.body || typeof res.body !== 'object') {
    throw new Error(`Failed to load current event: ${res.status}`);
  }
  return (res.body as { id: string }).id;
}
