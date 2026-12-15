import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { env } from '../config/env';
import { HOLD_EXPIRY_QUEUE, WAITLIST_OFFER_QUEUE } from './queue.constants';

@Module({
  imports: [
    BullModule.forRoot({
      connection: { url: env.redisUrl, maxRetriesPerRequest: null },
    }),
    BullModule.registerQueue(
      { name: HOLD_EXPIRY_QUEUE },
      { name: WAITLIST_OFFER_QUEUE },
    ),
  ],
  exports: [BullModule],
})
export class QueueModule {}