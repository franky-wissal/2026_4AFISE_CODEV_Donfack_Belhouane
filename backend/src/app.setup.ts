import { ValidationPipe, type INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { HttpExceptionFilter } from './presentation/exception-filters/http-exception.filter';

/** HTTP configuration shared by the server (main.ts) and the integration tests. */
export function configureApp(app: INestApplication): void {
  // A full batch of commands is larger than the default 100 kB of Express.
  (app as NestExpressApplication).useBodyParser('json', { limit: '1mb' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
}
