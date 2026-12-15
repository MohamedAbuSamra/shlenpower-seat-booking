import { Global, Module } from '@nestjs/common';
import { SeatsRealtimePublisher } from './seats-realtime.publisher';

@Global()
@Module({
  providers: [SeatsRealtimePublisher],
  exports: [SeatsRealtimePublisher],
})
export class RealtimeModule {}
