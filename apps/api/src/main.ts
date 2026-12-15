import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/http-exception.filter';
import { env } from './config/env';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableCors({
    origin: env.corsOrigin
      ? env.corsOrigin.split(',').map((o) => o.trim()).filter(Boolean)
      : true,
    exposedHeaders: ['Retry-After'],
  });
  await app.listen(env.port, '0.0.0.0');
  console.log(`API listening on ${env.port} (${env.instanceId})`);
}

bootstrap();
