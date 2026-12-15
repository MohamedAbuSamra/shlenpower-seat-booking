import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { BookingModule } from './booking/booking.module';
import { UserIdMiddleware } from './common/user-id.middleware';
import { QueueModule } from './queue/queue.module';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [RedisModule, QueueModule, BookingModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(UserIdMiddleware).forRoutes('*');
  }
}