import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../helpers/create-app';
import { SeedService } from '../../src/seed/seed.service';
import { demoAccounts, loginDemo, authHeader } from '../helpers/auth-helpers';

const validRequest = {
  title: 'Broken desk in lecture room',
  description: 'A desk in the lecture room has a cracked top and needs replacement soon.',
  categoryId: 4,
  building: 'Main Building',
  room: 'L-3',
  priority: 'LOW',
};

describe('Rejections (e2e)', () => {
  let app: INestApplication;
  let seed: SeedService;
  let alice: string;
  let carol: string;
  let david: string;
  let dispatcher: string;
  let carolId: number;

  beforeAll(async () => {
    app = await createApp();
    seed = app.get(SeedService);
  });
  afterAll(async () => app.close());
  beforeEach(async () => {
    await seed.run();
    alice = await loginDemo(app, demoAccounts.requester.email);
    carol = await loginDemo(app, demoAccounts.technician.email);
    david = await loginDemo(app, demoAccounts.technician2.email);
    dispatcher = await loginDemo(app, demoAccounts.dispatcher.email);
    const dash = await request(app.getHttpServer())
      .get('/api/dashboard')
      .set(authHeader(dispatcher));
    carolId = dash.body.data.technicianWorkloads.find(
      (t: any) => t.fullName === 'Carol Technician',
    ).technicianId;
  });

  it('rejects short description with 400', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send({ ...validRequest, description: 'too short' });
    expect(res.status).toBe(400);
  });

  it('rejects unknown body fields with 400', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send({ ...validRequest, status: 'CLOSED' });
    expect(res.status).toBe(400);
  });

  it('rejects malformed route id with 400', async () => {
    const res = await request(app.getHttpServer()).get('/api/requests/abc').set(authHeader(alice));
    expect(res.status).toBe(400);
  });

  it('rejects invalid enum priority with 400', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send({ ...validRequest, priority: 'URGENT' });
    expect(res.status).toBe(400);
  });

  it('rejects invalid pagination values with 400', async () => {
    const server = app.getHttpServer();
    for (const qs of ['page=0', 'limit=51', 'limit=1.5', 'page=abc']) {
      const res = await request(server).get(`/api/requests?${qs}`).set(authHeader(alice));
      expect(res.status).toBe(400);
    }
  });

  it('rejects cross-role operations with 403', async () => {
    const server = app.getHttpServer();
    const create = await request(server)
      .post('/api/requests')
      .set(authHeader(alice))
      .send(validRequest);
    const id = create.body.data.id;

    const requesterAssign = await request(server)
      .post(`/api/requests/${id}/assign`)
      .set(authHeader(alice))
      .send({ technicianId: carolId });
    expect(requesterAssign.status).toBe(403);

    const techCreate = await request(server)
      .post('/api/requests')
      .set(authHeader(carol))
      .send(validRequest);
    expect(techCreate.status).toBe(403);

    const dispatcherCreate = await request(server)
      .post('/api/requests')
      .set(authHeader(dispatcher))
      .send(validRequest);
    expect(dispatcherCreate.status).toBe(403);
  });

  it('rejects resolve before start with 409', async () => {
    const server = app.getHttpServer();
    const create = await request(server)
      .post('/api/requests')
      .set(authHeader(alice))
      .send({ ...validRequest, categoryId: 1 });
    const id = create.body.data.id;
    await request(server)
      .post(`/api/requests/${id}/assign`)
      .set(authHeader(dispatcher))
      .send({ technicianId: carolId });

    const res = await request(server)
      .post(`/api/requests/${id}/resolve`)
      .set(authHeader(carol))
      .send({ resolutionNote: 'Trying to resolve before starting the assigned job now.' });
    expect(res.status).toBe(409);
  });

  it('rejects actions by an unassigned technician with 403', async () => {
    const server = app.getHttpServer();
    const create = await request(server)
      .post('/api/requests')
      .set(authHeader(alice))
      .send({ ...validRequest, categoryId: 1 });
    const id = create.body.data.id;
    await request(server)
      .post(`/api/requests/${id}/assign`)
      .set(authHeader(dispatcher))
      .send({ technicianId: carolId });

    const res = await request(server).post(`/api/requests/${id}/start`).set(authHeader(david));
    expect(res.status).toBe(403);
  });

  it('rejects edit and cancel after assignment with 409', async () => {
    const server = app.getHttpServer();
    const create = await request(server)
      .post('/api/requests')
      .set(authHeader(alice))
      .send({ ...validRequest, categoryId: 1 });
    const id = create.body.data.id;
    await request(server)
      .post(`/api/requests/${id}/assign`)
      .set(authHeader(dispatcher))
      .send({ technicianId: carolId });

    const edit = await request(server)
      .patch(`/api/requests/${id}`)
      .set(authHeader(alice))
      .send({ title: 'Updated title after assignment' });
    expect(edit.status).toBe(409);

    const cancel = await request(server).post(`/api/requests/${id}/cancel`).set(authHeader(alice));
    expect(cancel.status).toBe(409);
  });

  it('rejects empty update body with 400', async () => {
    const server = app.getHttpServer();
    const create = await request(server)
      .post('/api/requests')
      .set(authHeader(alice))
      .send(validRequest);
    const id = create.body.data.id;
    const res = await request(server).patch(`/api/requests/${id}`).set(authHeader(alice)).send({});
    expect(res.status).toBe(400);
  });
});
