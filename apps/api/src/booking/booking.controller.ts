import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Request, Response } from 'express';
import type {
  CreateHoldRequest,
  HealthResponse,
  JoinWaitlistRequest,
} from '@shlenpower/contracts';
import { ApiError } from '../common/api-error';
import { getUserId } from '../common/user-id.middleware';
import { IdempotencyService } from '../common/idempotency.service';
import { RateLimitService } from '../common/rate-limit.service';
import { RedisService } from '../redis/redis.service';
import { getPool } from '../db/pool';
import { BookingService } from './booking.service';

@Controller()
export class BookingController {
  constructor(
    private readonly booking: BookingService,
    private readonly idempotency: IdempotencyService,
    private readonly rateLimit: RateLimitService,
    private readonly redis: RedisService,
  ) {}

  @Get('health')
  async health(): Promise<HealthResponse> {
    const withTimeout = async <T>(p: Promise<T>, ms: number): Promise<T> => {
      let timer: NodeJS.Timeout | undefined;
      try {
        return await Promise.race([
          p,
          new Promise<T>((_, reject) => {
            timer = setTimeout(() => reject(new Error('timeout')), ms);
          }),
        ]);
      } finally {
        if (timer) {
          clearTimeout(timer);
        }
      }
    };

    let db = false;
    let redisUp = false;
    try {
      await withTimeout(getPool().query('SELECT 1'), 2500);
      db = true;
    } catch {
      db = false;
    }
    try {
      const pong = await withTimeout(this.redis.client.ping(), 2500);
      redisUp = pong === 'PONG';
    } catch {
      redisUp = false;
    }
    // Assignment: always 200 with dependency status (also keeps Render free health checks unblocked).
    return {
      status: db && redisUp ? 'ok' : 'degraded',
      database: db ? 'up' : 'down',
      redis: redisUp ? 'up' : 'down',
    };
  }

  @Get('events/current')
  async getCurrentEvent() {
    const pool = (await import('../db/pool')).getPool();
    const { rows } = await pool.query(
      'SELECT id FROM events ORDER BY starts_at LIMIT 1',
    );
    if (rows.length === 0) {
      throw new ApiError('INVALID_REQUEST', 'No event available', 404);
    }
    return this.booking.getEvent(rows[0].id);
  }

  @Get('events/:eventId')
  async getEvent(@Param('eventId') eventId: string) {
    if (eventId === 'current') {
      return this.getCurrentEvent();
    }
    return this.booking.getEvent(eventId);
  }

  @Get('events/:eventId/seats')
  listSeats(@Param('eventId') eventId: string, @Req() req: Request) {
    return this.booking.listSeats(eventId, getUserId(req));
  }

  @Post('events/:eventId/holds')
  async createHold(
    @Param('eventId') eventId: string,
    @Body() body: CreateHoldRequest,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const userId = getUserId(req);
    const scope = `hold:${eventId}`;
    const cached = await this.idempotency.begin(userId, idempotencyKey, scope, body);
    if (cached !== 'fresh') {
      res.status(cached.status);
      return JSON.parse(cached.body);
    }
    await this.rateLimit.checkHoldRate(userId);
    const result = await this.booking.createHold(eventId, userId, body.seatIds ?? []);
    await this.idempotency.store(userId, idempotencyKey, scope, body, 201, result);
    res.status(201);
    return result;
  }

  @Post('holds/:holdId/confirm')
  async confirmHold(
    @Param('holdId') holdId: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers('idempotency-key') idempotencyKey?: string,
    @Body() body?: Record<string, never>,
  ) {
    const userId = getUserId(req);
    const scope = `confirm:${holdId}`;
    const cached = await this.idempotency.begin(userId, idempotencyKey, scope, body ?? {});
    if (cached !== 'fresh') {
      res.status(cached.status);
      return JSON.parse(cached.body);
    }
    const result = await this.booking.confirmHold(holdId, userId);
    await this.idempotency.store(userId, idempotencyKey, scope, body ?? {}, 200, result);
    return result;
  }

  @Delete('holds/:holdId')
  async cancelHold(@Param('holdId') holdId: string, @Req() req: Request, @Res() res: Response) {
    await this.booking.cancelHold(holdId, getUserId(req));
    res.status(204).send();
  }

  @Post('events/:eventId/waitlist')
  async joinWaitlist(
    @Param('eventId') eventId: string,
    @Body() body: JoinWaitlistRequest,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.booking.joinWaitlist(
      eventId,
      getUserId(req),
      body.section,
      body.count,
    );
    res.status(201);
    return result;
  }

  @Delete('waitlist/:entryId')
  async cancelWaitlist(@Param('entryId') entryId: string, @Req() req: Request, @Res() res: Response) {
    await this.booking.cancelWaitlist(entryId, getUserId(req));
    res.status(204).send();
  }

  @Get('me')
  getMe(@Req() req: Request) {
    return this.booking.getMe(getUserId(req));
  }
}