import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';

@Injectable()
export class UserIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const path = (req.originalUrl ?? req.url ?? req.path ?? '').split('?')[0];
    // Health + Socket.IO handshake must not require X-User-Id.
    if (
      path === '/health' ||
      path.endsWith('/health') ||
      path === '/socket.io' ||
      path.startsWith('/socket.io/')
    ) {
      next();
      return;
    }
    const userId = req.header('x-user-id') ?? req.header('X-User-Id');
    const max = env.userIdMax;
    if (!userId || userId.length === 0 || userId.length > max) {
      res.status(400).json({
        error: {
          code: 'INVALID_REQUEST',
          message: `X-User-Id header is required (1–${max} chars)`,
        },
      });
      return;
    }
    (req as Request & { userId: string }).userId = userId;
    next();
  }
}

export function getUserId(req: Request): string {
  return (req as Request & { userId: string }).userId;
}
