import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { UserIdMiddleware } from './common/user-id.middleware';
import { DatabaseModule } from './db/database.module';
import { BookingModule } from './modules/booking.module';
import { QueueModule } from './queue/queue.module';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [DatabaseModule, RedisModule, QueueModule, BookingModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(UserIdMiddleware).forRoutes('*');
  }
}
