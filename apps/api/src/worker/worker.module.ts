import { Module } from '@nestjs/common';
import { DatabaseModule } from '../db/database.module';
import { BookingModule } from '../modules/booking.module';
import { QueueModule } from '../queue/queue.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { RedisModule } from '../redis/redis.module';
import { ExpiryProcessor } from './expiry.processor';
import { WaitlistProcessor } from './waitlist.processor';

@Module({
  imports: [DatabaseModule, RedisModule, QueueModule, RealtimeModule, BookingModule],
  providers: [ExpiryProcessor, WaitlistProcessor],
})
export class WorkerModule {}
