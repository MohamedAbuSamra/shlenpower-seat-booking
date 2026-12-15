import { Injectable } from '@nestjs/common';
import { env } from '../config/env';
import { RedisService } from '../redis/redis.service';
import { ApiError } from './api-error';

@Injectable()
export class RateLimitService {
  constructor(private readonly redis: RedisService) {}

  async checkHoldRate(userId: string): Promise<void> {
    const windowSeconds = env.holdRateWindowSeconds;
    const limit = env.holdRateLimit;
    const now = Math.floor(Date.now() / 1000);
    const bucket = `hold_rate:${userId}:${Math.floor(now / windowSeconds)}`;
    const count = await this.redis.client.incr(bucket);
    if (count === 1) {
      await this.redis.client.expire(bucket, windowSeconds + 1);
    }
    if (count > limit) {
      const ttl = await this.redis.client.ttl(bucket);
      const retryAfter = ttl > 0 ? ttl : windowSeconds;
      const err = new ApiError('RATE_LIMITED', 'Too many hold requests', 429);
      (err as ApiError & { retryAfter: number }).retryAfter = retryAfter;
      throw err;
    }
  }
}
