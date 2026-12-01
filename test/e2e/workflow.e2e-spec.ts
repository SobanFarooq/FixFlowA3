import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../helpers/create-app';
import { SeedService } from '../../src/seed/seed.service';
import { demoAccounts, loginDemo, authHeader } from '../helpers/auth-helpers';

async function technicianIdByName(
  app: INestApplication,
  dispatcherToken: string,
  fullName: string,
): Promise<number> {
  const res = await request(app.getHttpServer())
    .get('/api/dashboard')
    .set(authHeader(dispatcherToken));
  const entry = res.body.data.technicianWorkloads.find((t: any) => t.fullName === fullName);
  return entry.technicianId;
}

describe('Workflow happy path (e2e)', () => {
  let app: INestApplication;
  let seed: SeedService;
  let alice: string;
  let bob: string;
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
    alice = await loginDemo(app, demoAccounts.requester.email);
    bob = await loginDemo(app, demoAccounts.requester2.email);
    carol = await loginDemo(app, demoAccounts.technician.email);
    dispatcher = await loginDemo(app, demoAccounts.dispatcher.email);
    carolId = await technicianIdByName(app, dispatcher, 'Carol Technician');
  });

  it('completes OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED, feedback, dashboard', async () => {
    const server = app.getHttpServer();

    const create = await request(server).post('/api/requests').set(authHeader(alice)).send({
      title: 'Projector broken in Room 204',
      description: 'The projector in Room 204 flickers and then switches off completely.',
      categoryId: 1,
      building: 'Science Block',
      room: '204',
      priority: 'HIGH',
    });
    expect(create.status).toBe(201);
    const id = create.body.data.id;
    expect(create.body.data.status).toBe('OPEN');

    const assign = await request(server)
      .post(`/api/requests/${id}/assign`)
      .set(authHeader(dispatcher))
      .send({ technicianId: carolId });
    expect(assign.status).toBe(200);
    expect(assign.body.data.status).toBe('ASSIGNED');

    const start = await request(server).post(`/api/requests/${id}/start`).set(authHeader(carol));
    expect(start.status).toBe(200);
    expect(start.body.data.status).toBe('IN_PROGRESS');

    const resolve = await request(server)
      .post(`/api/requests/${id}/resolve`)
      .set(authHeader(carol))
      .send({
        resolutionNote: 'Replaced the projector bulb and verified it works for a full minute.',
      });
    expect(resolve.status).toBe(200);
    expect(resolve.body.data.status).toBe('RESOLVED');

    const close = await request(server).post(`/api/requests/${id}/close`).set(authHeader(alice));
    expect(close.status).toBe(200);
    expect(close.body.data.status).toBe('CLOSED');

    const feedback = await request(server)
      .post(`/api/requests/${id}/feedback`)
      .set(authHeader(alice))
      .send({ rating: 5, comment: 'Excellent and fast service.' });
    expect(feedback.status).toBe(200);

    const dash = await request(server).get('/api/dashboard').set(authHeader(alice));
    expect(dash.status).toBe(200);
    expect(dash.body.data.countsByStatus.CLOSED).toBeGreaterThanOrEqual(1);

    const details = await request(server).get(`/api/requests/${id}`).set(authHeader(alice));
    expect(details.body.data.history.length).toBe(5);
  });

  it('rejects cross-requester access to another user record with 403', async () => {
    const create = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send({
        title: 'Leaking tap near lab',
        description: 'A tap near the chemistry lab keeps dripping even when fully closed.',
        categoryId: 2,
        building: 'Science Block',
        room: 'B-12',
        priority: 'MEDIUM',
      });
    const id = create.body.data.id;

    const res = await request(app.getHttpServer()).get(`/api/requests/${id}`).set(authHeader(bob));
    expect(res.status).toBe(403);
  });
});
