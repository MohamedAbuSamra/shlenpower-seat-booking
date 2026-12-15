import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { ApiError } from './api-error';

@Injectable()
export class UserIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const path = (req.originalUrl ?? req.url ?? req.path ?? '').split('?')[0];
    if (path === '/health' || path.endsWith('/health')) {
      next();
      return;
    }
    const userId = req.header('x-user-id') ?? req.header('X-User-Id');
    if (!userId || userId.length === 0 || userId.length > 50) {
      res.status(400).json({
        error: { code: 'INVALID_REQUEST', message: 'X-User-Id header is required (1–50 chars)' },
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