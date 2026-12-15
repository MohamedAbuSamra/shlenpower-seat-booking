import type { ApiErrorBody } from '@shlenpower/contracts';
import { publicEnv } from '@/lib/env';

export interface ApiResult<T> {
  data?: T;
  error?: ApiErrorBody;
  status: number;
  retryAfter?: number;
}

function parseJson(text: string): unknown {
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  userId: string,
  options: RequestInit = {},
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(`${publicEnv.apiUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': userId,
        ...(options.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    return {
      status: 0,
      error: { code: 'INVALID_REQUEST', message: 'Network error' },
    };
  }

  const retryAfter = res.headers.get('Retry-After');
  const json = parseJson(await res.text()) as
    | { error?: ApiErrorBody }
    | T
    | null;

  if (!res.ok) {
    const body = json && typeof json === 'object' && 'error' in json ? json : null;
    return {
      status: res.status,
      error: body?.error ?? { code: 'INVALID_REQUEST', message: res.statusText },
      retryAfter: retryAfter ? Number(retryAfter) : undefined,
    };
  }

  return { status: res.status, data: json as T };
}
