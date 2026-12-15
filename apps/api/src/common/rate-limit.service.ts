import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { ApiError } from './api-error';

const LIMIT = 10;
const WINDOW_SECONDS = 60;

@Injectable()
export class RateLimitService {
  constructor(private readonly redis: RedisService) {}

  async checkHoldRate(userId: string): Promise<void> {
    const now = Math.floor(Date.now() / 1000);
    const bucket = `hold_rate:${userId}:${Math.floor(now / WINDOW_SECONDS)}`;
    const count = await this.redis.client.incr(bucket);
    if (count === 1) {
      await this.redis.client.expire(bucket, WINDOW_SECONDS + 1);
    }
    if (count > LIMIT) {
      const ttl = await this.redis.client.ttl(bucket);
      const retryAfter = ttl > 0 ? ttl : WINDOW_SECONDS;
      const err = new ApiError('RATE_LIMITED', 'Too many hold requests', 429);
      (err as ApiError & { retryAfter: number }).retryAfter = retryAfter;
      throw err;
    }
  }
}