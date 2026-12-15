import { Injectable, Logger } from '@nestjs/common';
import type { SeatsChangedEvent, SeatsChangedReason } from '@shlenpower/contracts';
import { RedisService } from '../redis/redis.service';
import { SEATS_CHANGED_CHANNEL } from './seats-realtime.constants';

/**
 * Fan-out seat map invalidations over Redis so API instances and workers
 * all notify connected Socket.IO clients (multi-instance safe).
 */
@Injectable()
export class SeatsRealtimePublisher {
  private readonly logger = new Logger(SeatsRealtimePublisher.name);

  constructor(private readonly redis: RedisService) {}

  async publish(eventId: string, reason: SeatsChangedReason): Promise<void> {
    const payload: SeatsChangedEvent = {
      eventId,
      reason,
      at: new Date().toISOString(),
    };
    try {
      await this.redis.client.publish(SEATS_CHANGED_CHANNEL, JSON.stringify(payload));
    } catch (err) {
      this.logger.warn(`Failed to publish seats change (${reason}): ${String(err)}`);
    }
  }
}
