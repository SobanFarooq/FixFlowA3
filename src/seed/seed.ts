import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from '../config/configuration';
import { validateEnv } from '../config/env.validation';
import { SeedModule } from './seed.module';
import { SeedService } from './seed.service';

/**
 * Standalone seed CLI context. `npm run seed` runs this. Because storage is
 * in-memory, this does not fill an already-running server; use SEED_ON_BOOT=true
 * to seed on server start. This command proves the seed logic runs standalone.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration], validate: validateEnv }),
    SeedModule,
  ],
})
class SeedAppModule {}

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(SeedAppModule, {
    logger: ['error', 'warn', 'log'],
  });
  const seed = app.get(SeedService);
  const summary = await seed.run();
  // eslint-disable-next-line no-console
  console.log('Demo accounts (password: Demo1234):');
  // eslint-disable-next-line no-console
  console.log('  Requesters : alice@campus.edu, bob@campus.edu');
  // eslint-disable-next-line no-console
  console.log('  Technicians: carol@campus.edu, david@campus.edu, eva@campus.edu');
  // eslint-disable-next-line no-console
  console.log('  Dispatcher : frank@campus.edu');
  // eslint-disable-next-line no-console
  console.log('Summary:', summary);
  await app.close();
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
