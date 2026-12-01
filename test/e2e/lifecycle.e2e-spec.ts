import { INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../helpers/create-app';
import { SeedService } from '../../src/seed/seed.service';
import { demoAccounts, loginDemo, authHeader } from '../helpers/auth-helpers';

describe('Lifecycle & cross-cutting (e2e)', () => {
  let app: INestApplication;
  let seed: SeedService;
  let alice: string;
  let logSpy: jest.SpyInstance;

  beforeAll(async () => {
    process.env.LIFECYCLE_TRACE = 'true';
    app = await createApp();
    seed = app.get(SeedService);
  });
  afterAll(async () => {
    await app.close();
    process.env.LIFECYCLE_TRACE = 'false';
  });
  beforeEach(async () => {
    await seed.run();
    alice = await loginDemo(app, demoAccounts.requester.email);
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });
  afterEach(() => logSpy.mockRestore());

  const body = {
    title: 'Lifecycle test request',
    description: 'A request created specifically to observe the full request lifecycle pipeline.',
    categoryId: 1,
    building: 'Main Building',
    room: 'L-9',
    priority: 'LOW',
  };

  it('returns X-Request-Id and wraps successful responses', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send(body);
    expect(res.status).toBe(201);
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.body.success).toBe(true);
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
    expect(res.body.data.id).toBeDefined();

    const logged = logSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(logged).toContain('JwtAuthGuard');
    expect(logged).toContain('RolesGuard');
    expect(logged).toContain('pipe:validation');
    expect(logged).toContain('controller');
    expect(logged).toContain('POST /api/requests');
    expect(logged).toContain('201');
  });

  it('still assigns a request id and logs a 401 for unauthenticated calls', async () => {
    const res = await request(app.getHttpServer()).get('/api/dashboard');
    expect(res.status).toBe(401);
    expect(res.headers['x-request-id']).toBeDefined();
    // Standard Nest error body, not wrapped as success.
    expect(res.body.success).toBeUndefined();

    const logged = logSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(logged).toContain('GET /api/dashboard');
    expect(logged).toContain('401');
  });

  it('still assigns a request id and logs a 400 for validation failures', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send({ ...body, description: 'short' });
    expect(res.status).toBe(400);
    expect(res.headers['x-request-id']).toBeDefined();

    const logged = logSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(logged).toContain('POST /api/requests');
    expect(logged).toContain('400');
    // Controller is skipped after a validation failure.
    expect(logged).not.toContain('controller');
  });
});
