import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('v1', {
    // GraphQL vive en /graphql sin prefijo; el prefijo aplica a REST
    // (webhooks de pagos y API abierta para terceros).
    exclude: ['graphql', 'healthz'],
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({ origin: process.env.WEB_ORIGIN?.split(',') ?? true, credentials: true });
  app.enableShutdownHooks();

  await app.listen(Number(process.env.PORT ?? 4000));
}
bootstrap();
