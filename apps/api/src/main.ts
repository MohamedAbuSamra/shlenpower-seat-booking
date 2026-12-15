import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableCors({ origin: true, exposedHeaders: ['Retry-After'] });
  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, '0.0.0.0');
  console.log(`API listening on ${port} (${process.env.INSTANCE_ID ?? 'local'})`);
}

bootstrap();