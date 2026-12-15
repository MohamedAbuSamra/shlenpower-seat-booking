import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { Response } from 'express';
import { ApiError, errorBody } from './api-error';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    if (exception instanceof ApiError) {
      const retryAfter = (exception as ApiError & { retryAfter?: number }).retryAfter;
      if (retryAfter !== undefined) {
        res.setHeader('Retry-After', String(retryAfter));
      }
      res.status(exception.status).json(errorBody(exception.code, exception.message, exception.extra));
      return;
    }
    if (exception instanceof HttpException) {
      res.status(exception.getStatus()).json(
        errorBody('INVALID_REQUEST', exception.message, {}),
      );
      return;
    }
    console.error(exception);
    res.status(500).json(errorBody('INVALID_REQUEST', 'Internal server error'));
  }
}