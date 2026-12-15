import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { UserIdMiddleware } from './common/user-id.middleware';
import { DatabaseModule } from './db/database.module';
import { BookingModule } from './modules/booking.module';
import { QueueModule } from './queue/queue.module';
import { RealtimeModule } from './realtime/realtime.module';
import { SeatsGateway } from './realtime/seats.gateway';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [DatabaseModule, RedisModule, QueueModule, RealtimeModule, BookingModule],
  providers: [SeatsGateway],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(UserIdMiddleware).forRoutes('*');
  }
}
