import { Module } from '@nestjs/common';
import { IdempotencyService } from '../common/idempotency.service';
import { RateLimitService } from '../common/rate-limit.service';
import { BookingController } from '../controllers/booking.controller';
import { DatabaseModule } from '../db/database.module';
import { QueueModule } from '../queue/queue.module';
import { BookingRepository } from '../repositories/booking.repository';
import { BookingService } from '../services/booking.service';

@Module({
  imports: [DatabaseModule, QueueModule],
  controllers: [BookingController],
  providers: [BookingService, BookingRepository, IdempotencyService, RateLimitService],
  exports: [BookingService],
})
export class BookingModule {}

