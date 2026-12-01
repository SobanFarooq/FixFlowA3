import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../helpers/create-app';
import { SeedService } from '../../src/seed/seed.service';
import { demoAccounts, loginDemo, authHeader, registerAndLogin } from '../helpers/auth-helpers';

describe('Concurrency (e2e)', () => {
  let app: INestApplication;
  let seed: SeedService;
  let alice: string;
  let dispatcher: string;
  let carolId: number;

  beforeAll(async () => {
    app = await createApp();
    seed = app.get(SeedService);
  });
  afterAll(async () => app.close());
  beforeEach(async () => {
    await seed.run();
    alice = (await registerAndLogin(app, 'concurrency-requester@campus.edu')).token;
    dispatcher = await loginDemo(app, demoAccounts.dispatcher.email);
    const dash = await request(app.getHttpServer())
      .get('/api/dashboard')
      .set(authHeader(dispatcher));
    carolId = dash.body.data.technicianWorkloads.find(
      (t: any) => t.fullName === 'Carol Technician',
    ).technicianId;
  });

  async function createOpen(title: string): Promise<number> {
    const res = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send({
        title,
        description: 'A reported maintenance problem that requires a qualified technician soon.',
        categoryId: 1,
        building: 'Main Building',
        room: 'X-1',
        priority: 'MEDIUM',
      });
    expect(res.status).toBe(201);
    return res.body.data.id;
  }

  it('only one of several competing assigns succeeds and adds one history row', async () => {
    const server = app.getHttpServer();
    // Bring Carol to exactly two active jobs (seed already gives her one).
    const dash = await request(server).get('/api/dashboard').set(authHeader(dispatcher));
    const currentLoad = dash.body.data.technicianWorkloads.find(
      (t: any) => t.technicianId === carolId,
    ).workload;
    const toFill = 2 - currentLoad;
    for (let i = 0; i < toFill; i++) {
      const id = await createOpen(`Fill ${i}`);
      await request(server)
        .post(`/api/requests/${id}/assign`)
        .set(authHeader(dispatcher))
        .send({ technicianId: carolId });
    }

    const target = await createOpen('Contended job');
    const before = await request(server).get(`/api/requests/${target}`).set(authHeader(dispatcher));
    const historyBefore = before.body.data.history.length;

    const attempts = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(server)
          .post(`/api/requests/${target}/assign`)
          .set(authHeader(dispatcher))
          .send({ technicianId: carolId }),
      ),
    );
    const okCount = attempts.filter((r) => r.status === 200).length;
    expect(okCount).toBe(1);

    const after = await request(server).get(`/api/requests/${target}`).set(authHeader(dispatcher));
    expect(after.body.data.history.length).toBe(historyBefore + 1);
  });

  it('only one of several competing creates succeeds at the active limit', async () => {
    for (let i = 0; i < 4; i++) {
      await createOpen(`Existing ${i}`);
    }
    const attempts = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app.getHttpServer()).post('/api/requests').set(authHeader(alice)).send({
          title: 'Competing create request',
          description: 'A request fired concurrently with others to test the active limit guard.',
          categoryId: 1,
          building: 'Main Building',
          room: 'Y-1',
          priority: 'LOW',
        }),
      ),
    );
    const okCount = attempts.filter((r) => r.status === 201).length;
    expect(okCount).toBe(1);
  });
});
