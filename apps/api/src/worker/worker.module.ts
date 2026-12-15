import { Module } from '@nestjs/common';
import { BookingModule } from '../booking/booking.module';
import { QueueModule } from '../queue/queue.module';
import { RedisModule } from '../redis/redis.module';
import { ExpiryProcessor } from './expiry.processor';
import { WaitlistProcessor } from './waitlist.processor';

@Module({
  imports: [RedisModule, QueueModule, BookingModule],
  providers: [ExpiryProcessor, WaitlistProcessor],
})
export class WorkerModule {}