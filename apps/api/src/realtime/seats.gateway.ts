import { Logger, OnModuleDestroy } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type {
  SeatsChangedEvent,
} from '@shlenpower/contracts';
import { SEATS_CHANGED_EVENT, SEATS_JOIN_EVENT } from '@shlenpower/contracts';
import type { Server, Socket } from 'socket.io';
import Redis from 'ioredis';
import { env } from '../config/env';
import { RedisService } from '../redis/redis.service';
import { SEATS_CHANGED_CHANNEL } from './seats-realtime.constants';

function eventRoom(eventId: string): string {
  return `event:${eventId}`;
}

@WebSocketGateway({
  cors: {
    origin: env.corsOrigin
      ? env.corsOrigin.split(',').map((o) => o.trim()).filter(Boolean)
      : true,
  },
  transports: ['websocket', 'polling'],
})
export class SeatsGateway implements OnGatewayInit, OnModuleDestroy {
  private readonly logger = new Logger(SeatsGateway.name);
  private subscriber: Redis | null = null;

  @WebSocketServer()
  server!: Server;

  constructor(private readonly redis: RedisService) {}

  afterInit(): void {
    this.subscriber = this.redis.client.duplicate();
    this.subscriber.on('message', (channel, raw) => {
      if (channel !== SEATS_CHANGED_CHANNEL) {
        return;
      }
      try {
        const payload = JSON.parse(raw) as SeatsChangedEvent;
        if (!payload?.eventId) {
          return;
        }
        this.server.to(eventRoom(payload.eventId)).emit(SEATS_CHANGED_EVENT, payload);
      } catch {
        this.logger.warn('Ignored invalid seats:changed payload');
      }
    });
    void this.subscriber
      .subscribe(SEATS_CHANGED_CHANNEL)
      .then(() => this.logger.log('Seats Socket.IO gateway ready'))
      .catch((err: Error) => this.logger.error(`Redis subscribe failed: ${err.message}`));
  }

  async onModuleDestroy(): Promise<void> {
    if (this.subscriber) {
      await this.subscriber.quit();
      this.subscriber = null;
    }
  }

  @SubscribeMessage(SEATS_JOIN_EVENT)
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { eventId?: string },
  ): { ok: boolean } {
    const eventId = body?.eventId?.trim();
    if (!eventId) {
      return { ok: false };
    }
    void client.join(eventRoom(eventId));
    return { ok: true };
  }
}
