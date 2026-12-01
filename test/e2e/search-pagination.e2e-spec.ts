import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../helpers/create-app';
import { SeedService } from '../../src/seed/seed.service';
import { demoAccounts, loginDemo, authHeader, registerAndLogin } from '../helpers/auth-helpers';

describe('Search, filters, pagination (e2e)', () => {
  let app: INestApplication;
  let seed: SeedService;
  let alice: string;
  let bob: string;
  let dispatcher: string;

  beforeAll(async () => {
    app = await createApp();
    seed = app.get(SeedService);
  });
  afterAll(async () => app.close());

  beforeEach(async () => {
    await seed.run();
    alice = (await registerAndLogin(app, 'search-requester@campus.edu')).token;
    bob = await loginDemo(app, demoAccounts.requester2.email);
    dispatcher = await loginDemo(app, demoAccounts.dispatcher.email);
  });

  async function create(title: string, categoryId: number, priority: string) {
    return request(app.getHttpServer()).post('/api/requests').set(authHeader(alice)).send({
      title,
      description: 'A maintenance issue that has been reported and needs prompt attention.',
      categoryId,
      building: 'Library',
      room: 'R-1',
      priority,
    });
  }

  it('combines search, filters and pagination and reports totals', async () => {
    await create('Projector flickering badly', 3, 'HIGH');
    await create('Projector mount loose', 3, 'LOW');
    await create('Water pipe leaking', 2, 'HIGH');
    await create('Network switch failure', 3, 'MEDIUM');

    const server = app.getHttpServer();

    const search = await request(server)
      .get('/api/requests?search=projector')
      .set(authHeader(alice));
    expect(search.status).toBe(200);
    expect(search.body.data.pagination.totalItems).toBe(2);
    expect(
      search.body.data.items.every((r: any) => r.title.toLowerCase().includes('projector')),
    ).toBe(true);

    const filtered = await request(server)
      .get('/api/requests?categoryId=3&priority=HIGH')
      .set(authHeader(alice));
    expect(filtered.body.data.pagination.totalItems).toBe(1);

    const paged = await request(server).get('/api/requests?page=1&limit=2').set(authHeader(alice));
    expect(paged.body.data.items.length).toBe(2);
    expect(paged.body.data.pagination.totalItems).toBe(4);
    expect(paged.body.data.pagination.totalPages).toBe(2);
  });

  it('scopes requesters to their own records', async () => {
    await create('Alice private issue', 1, 'LOW');
    const bobList = await request(app.getHttpServer()).get('/api/requests').set(authHeader(bob));
    // Bob has the seeded requests only, none of Alice's new one.
    expect(bobList.body.data.items.every((r: any) => r.title !== 'Alice private issue')).toBe(true);
  });

  it('deactivating a category blocks new requests but keeps history', async () => {
    const list = await request(app.getHttpServer()).get('/api/categories').set(authHeader(alice));
    const furniture = list.body.data.find((c: any) => c.name === 'Furniture');

    const patch = await request(app.getHttpServer())
      .patch(`/api/categories/${furniture.id}`)
      .set(authHeader(dispatcher))
      .send({ active: false });
    expect(patch.status).toBe(200);

    const blocked = await request(app.getHttpServer())
      .post('/api/requests')
      .set(authHeader(alice))
      .send({
        title: 'New furniture request',
        description: 'A newly requested furniture repair that should be blocked right away.',
        categoryId: furniture.id,
        building: 'Library',
        room: 'R-2',
        priority: 'LOW',
      });
    expect(blocked.status).toBe(409);

    // Historical requests referencing the category are still listed.
    const stillThere = await request(app.getHttpServer())
      .get(`/api/requests?categoryId=${furniture.id}`)
      .set(authHeader(dispatcher));
    expect(stillThere.body.data.pagination.totalItems).toBeGreaterThanOrEqual(1);
  });

  it('seed reset restores the baseline data', async () => {
    const before = await request(app.getHttpServer())
      .get('/api/dashboard')
      .set(authHeader(dispatcher));
    const baseline = before.body.data.countsByStatus;
    await seed.run();
    const after = await request(app.getHttpServer())
      .get('/api/dashboard')
      .set(authHeader(dispatcher));
    expect(after.body.data.countsByStatus).toEqual(baseline);
  });
});
