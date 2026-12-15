const API = process.env.API_BASE_URL ?? 'http://localhost:8080';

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
  const pool = (await import('../src/db/pool')).getPool();
  const { rows } = await pool.query('SELECT id FROM events LIMIT 1');
  if (rows.length === 0) {
    throw new Error('No event — run migrations and seed');
  }
  return rows[0].id as string;
}