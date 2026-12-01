import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TracedValidationPipe } from '../src/common/pipes/traced-validation.pipe';
import { AppModule } from '../src/app.module';
import { FIXFLOW_STORE } from '../src/storage/storage.tokens';
import { AuthService } from '../src/auth/auth.service';
import { FakeStore } from './fakes/fake-store';

process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-jwt-secret-value-1234567890';
process.env.SEED_ON_BOOT = 'false';

describe('Store provider replacement', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(FIXFLOW_STORE)
      .useClass(FakeStore)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new TracedValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });
  afterAll(async () => app.close());

  it('uses the fake store without editing business-service code', async () => {
    const auth = app.get(AuthService);
    const user = await auth.register({
      fullName: 'Fake Store User',
      email: 'fake@campus.edu',
      password: 'Password1',
    });
    // FakeStore starts ids at 1000, so the first user id is 1001.
    expect(user.id).toBe(1001);
  });
});
