import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TracedValidationPipe } from '../../src/common/pipes/traced-validation.pipe';
import { AppModule } from '../../src/app.module';

// Ensure required env exists before ConfigModule validates at compile time.
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-jwt-secret-value-1234567890';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '1h';
process.env.SEED_ON_BOOT = 'false';
process.env.LIFECYCLE_TRACE = process.env.LIFECYCLE_TRACE ?? 'false';

/**
 * Build a fully wired Nest application identical to production bootstrap
 * (global /api prefix + global validation pipe), for supertest e2e tests.
 */
export async function createApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new TracedValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  await app.init();
  return app;
}
