import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { createApp } from '../helpers/create-app';
import { SeedService } from '../../src/seed/seed.service';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let seed: SeedService;

  beforeAll(async () => {
    app = await createApp();
    seed = app.get(SeedService);
  });
  afterAll(async () => app.close());
  beforeEach(async () => seed.run());

  it('registers a requester and never returns password data', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ fullName: 'New User', email: 'new@campus.edu', password: 'Password1' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('new@campus.edu');
    expect(res.body.data.role).toBe('REQUESTER');
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it('rejects duplicate email with 409 (normalized)', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ fullName: 'Dup User', email: 'dup@campus.edu', password: 'Password1' });
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ fullName: 'Dup User', email: 'DUP@campus.edu', password: 'Password1' });
    expect(res.status).toBe(409);
  });

  it('rejects wrong password with 401', async () => {
    await seed.run();
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'alice@campus.edu', password: 'WrongPass9' });
    expect(res.status).toBe(401);
  });

  it('rejects role escalation attempt on register with 400', async () => {
    const res = await request(app.getHttpServer()).post('/api/auth/register').send({
      fullName: 'Hacker',
      email: 'hacker@campus.edu',
      password: 'Password1',
      role: 'DISPATCHER',
    });
    expect(res.status).toBe(400);
  });

  it('logs in with valid credentials and returns an access token', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'alice@campus.edu', password: 'Demo1234' });
    expect(res.status).toBe(200);
    expect(typeof res.body.data.accessToken).toBe('string');
  });

  it('rejects missing, invalid and expired tokens with 401', async () => {
    const server = app.getHttpServer();

    const missing = await request(server).get('/api/dashboard');
    expect(missing.status).toBe(401);

    const invalid = await request(server)
      .get('/api/dashboard')
      .set('Authorization', 'Bearer not-a-real-token');
    expect(invalid.status).toBe(401);

    const jwt = app.get(JwtService);
    const expired = await jwt.signAsync(
      { sub: 1, role: 'REQUESTER', email: 'alice@campus.edu' },
      { expiresIn: '-1s' },
    );
    const expiredRes = await request(server)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${expired}`);
    expect(expiredRes.status).toBe(401);
  });
});
