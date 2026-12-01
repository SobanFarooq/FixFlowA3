import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { TracedValidationPipe } from './common/pipes/traced-validation.pipe';
import { SeedService } from './seed/seed.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.setGlobalPrefix('api');

  // Global validation: transform + whitelist + forbidNonWhitelisted.
  app.useGlobalPipes(
    new TracedValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const config = app.get(ConfigService);
  const port = config.get<number>('port') ?? 3000;

  if (config.get<boolean>('seedOnBoot')) {
    await app.get(SeedService).run();
  }

  await app.listen(port);
  Logger.log(`FixFlow API running on http://localhost:${port}/api`, 'Bootstrap');
}

bootstrap();
