import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { RedisService } from '../redis/redis.service';
import { ApiError } from './api-error';

const TTL_SECONDS = 24 * 60 * 60;

type StoredResponse = {
  status: number;
  body: string;
  requestHash: string;
};

@Injectable()
export class IdempotencyService {
  constructor(private readonly redis: RedisService) {}

  private key(userId: string, idempotencyKey: string, scope: string): string {
    return `idem:${scope}:${userId}:${idempotencyKey}`;
  }

  hashBody(body: unknown): string {
    return createHash('sha256').update(JSON.stringify(body ?? {})).digest('hex');
  }

  async begin(
    userId: string,
    idempotencyKey: string | undefined,
    scope: string,
    body: unknown,
  ): Promise<'fresh' | StoredResponse> {
    if (!idempotencyKey) {
      return 'fresh';
    }
    const k = this.key(userId, idempotencyKey, scope);
    const raw = await this.redis.client.get(k);
    const requestHash = this.hashBody(body);
    if (raw) {
      const stored = JSON.parse(raw) as StoredResponse;
      if (stored.requestHash !== requestHash) {
        throw new ApiError('IDEMPOTENCY_KEY_REUSED', 'Idempotency key reused with different body', 422);
      }
      return stored;
    }
    const lock = await this.redis.client.set(k, JSON.stringify({ pending: true, requestHash }), 'EX', TTL_SECONDS, 'NX');
    if (!lock) {
      const again = await this.redis.client.get(k);
      if (again) {
        const stored = JSON.parse(again) as StoredResponse & { pending?: boolean };
        if (stored.pending) {
          await new Promise((r) => setTimeout(r, 50));
          return this.begin(userId, idempotencyKey, scope, body);
        }
        if (stored.requestHash !== requestHash) {
          throw new ApiError('IDEMPOTENCY_KEY_REUSED', 'Idempotency key reused with different body', 422);
        }
        return stored;
      }
    }
    return 'fresh';
  }

  async store(
    userId: string,
    idempotencyKey: string | undefined,
    scope: string,
    body: unknown,
    status: number,
    responseBody: unknown,
  ): Promise<void> {
    if (!idempotencyKey) {
      return;
    }
    const k = this.key(userId, idempotencyKey, scope);
    const stored: StoredResponse = {
      status,
      body: JSON.stringify(responseBody),
      requestHash: this.hashBody(body),
    };
    await this.redis.client.set(k, JSON.stringify(stored), 'EX', TTL_SECONDS);
  }
}