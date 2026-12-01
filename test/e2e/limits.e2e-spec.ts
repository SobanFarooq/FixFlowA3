import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../helpers/create-app';
import { SeedService } from '../../src/seed/seed.service';
import { demoAccounts, loginDemo, authHeader, registerAndLogin } from '../helpers/auth-helpers';

const base = {
  description: 'A ceiling fan in the corridor has stopped working and needs a technician.',
  building: 'Main Building',
  room: 'C-1',
  priority: 'MEDIUM',
};

describe('Limits (e2e)', () => {
  let app: INestApplication;
  let seed: SeedService;
  let alice: string;
  let carol: string;
  let dispatcher: string;
  let carolId: number;

  beforeAll(async () => {
    app = await createApp();
    seed = app.get(SeedService);
  });
  afterAll(async () => app.close());
  beforeEach(async () => {
    await seed.run();
    alice = (await registerAndLogin(app, 'limits-requester@campus.edu')).token;
    carol = await loginDemo(app, demoAccounts.technician.email);
    dispatcher = await loginDemo(app, demoAccounts.dispatcher.email);
    const dash = await request(app.getHttpServer())
      .get('/api/dashboard')
      .set(authHeader(dispatcher));
    carolId = dash.body.data.technicianWorkloads.find(
      (t: any) => t.fullName === 'Carol Technician',
    ).technicianId;
  });

  async function createOpen(categoryId: number, n: number): Promise<number> {
    const res = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send({ ...base, title: `Fan repair request number ${n}`, categoryId });
    expect(res.status).toBe(201);
    return res.body.data.id;
  }

  it('rejects a sixth active request with 409', async () => {
    for (let i = 0; i < 5; i++) {
      await createOpen(1, i);
    }
    const res = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send({ ...base, title: 'Sixth active request', categoryId: 1 });
    expect(res.status).toBe(409);
  });

  it('rejects assigning beyond three active jobs for one technician with 409', async () => {
    const server = app.getHttpServer();
    const dash = await request(server).get('/api/dashboard').set(authHeader(dispatcher));
    const currentLoad = dash.body.data.technicianWorkloads.find(
      (t: any) => t.technicianId === carolId,
    ).workload;

    // Fill Carol up to exactly three active jobs.
    const toFill = 3 - currentLoad;
    const ids: number[] = [];
    for (let i = 0; i < toFill; i++) {
      ids.push(await createOpen(1, i));
    }
    for (const id of ids) {
      const res = await request(server)
        .post(`/api/requests/${id}/assign`)
        .set(authHeader(dispatcher))
        .send({ technicianId: carolId });
      expect(res.status).toBe(200);
    }

    // The next assignment exceeds the cap.
    const overflow = await createOpen(1, 99);
    const res = await request(server)
      .post(`/api/requests/${overflow}/assign`)
      .set(authHeader(dispatcher))
      .send({ technicianId: carolId });
    expect(res.status).toBe(409);
  });

  it('rejects an unsupported category assignment with 409', async () => {
    const id = await createOpen(3, 0); // IT Support, not supported by Carol
    const res = await request(app.getHttpServer())
      .post(`/api/requests/${id}/assign`)
      .set(authHeader(dispatcher))
      .send({ technicianId: carolId });
    expect(res.status).toBe(409);
  });

  it('rejects a reopen that exceeds the owner active limit with 409', async () => {
    // 4 open requests + 1 resolved = 5 active for alice.
    for (let i = 0; i < 4; i++) {
      await createOpen(1, i);
    }
    const resolvedId = await createOpen(1, 99);
    await request(app.getHttpServer())
      .post(`/api/requests/${resolvedId}/assign`)
      .set(authHeader(dispatcher))
      .send({ technicianId: carolId });
    await request(app.getHttpServer())
      .post(`/api/requests/${resolvedId}/start`)
      .set(authHeader(carol));
    await request(app.getHttpServer())
      .post(`/api/requests/${resolvedId}/resolve`)
      .set(authHeader(carol))
      .send({
        resolutionNote: 'Fixed the wobbling ceiling fan mount and tested all speed settings.',
      });

    const res = await request(app.getHttpServer())
      .post(`/api/requests/${resolvedId}/reopen`)
      .set(authHeader(alice))
      .send({ reason: 'The fan is still making a rattling noise at high speed again.' });
    expect(res.status).toBe(409);
  });
});
