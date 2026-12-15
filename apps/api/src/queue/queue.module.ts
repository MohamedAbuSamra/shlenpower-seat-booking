import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { HOLD_EXPIRY_QUEUE, WAITLIST_OFFER_QUEUE } from './queue.constants';

const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';

@Module({
  imports: [
    BullModule.forRoot({
      connection: { url: redisUrl, maxRetriesPerRequest: null },
    }),
    BullModule.registerQueue(
      { name: HOLD_EXPIRY_QUEUE },
      { name: WAITLIST_OFFER_QUEUE },
    ),
  ],
  exports: [BullModule],
})
export class QueueModule {}