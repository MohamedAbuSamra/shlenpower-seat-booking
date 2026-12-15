import { Module } from '@nestjs/common';
import { IdempotencyService } from '../common/idempotency.service';
import { RateLimitService } from '../common/rate-limit.service';
import { QueueModule } from '../queue/queue.module';
import { BookingController } from './booking.controller';
import { BookingService } from './booking.service';

@Module({
  imports: [QueueModule],
  controllers: [BookingController],
  providers: [BookingService, IdempotencyService, RateLimitService],
  exports: [BookingService],
})
export class BookingModule {}