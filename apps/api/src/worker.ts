import { NestFactory } from '@nestjs/core';
import { env } from './config/env';
import { WorkerModule } from './worker/worker.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(WorkerModule, {
    logger: ['error', 'warn', 'log'],
  });
  console.log(`Worker started (${env.workerId})`);
  await app.init();
}

bootstrap();
