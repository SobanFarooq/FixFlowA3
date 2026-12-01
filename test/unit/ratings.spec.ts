import { Role } from '../../src/common/enums';
import { ReportsService } from '../../src/reports/reports.service';
import { FakeStore } from '../fakes/fake-store';

describe('technician ratings', () => {
  function buildStore() {
    const store = new FakeStore();
    const t1 = store.createUser({
      fullName: 'Tech One',
      email: 't1@x.edu',
      passwordHash: 'x',
      role: Role.TECHNICIAN,
      supportedCategoryIds: [],
    });
    const t2 = store.createUser({
      fullName: 'Tech Two',
      email: 't2@x.edu',
      passwordHash: 'x',
      role: Role.TECHNICIAN,
      supportedCategoryIds: [],
    });
    return { store, t1, t2 };
  }

  it('returns null average when a technician has no feedback', () => {
    const { store, t1, t2 } = buildStore();
    const report = new ReportsService(store).technicianRatings();
    const one = report.find((r) => r.technicianId === t1.id)!;
    expect(one.feedbackCount).toBe(0);
    expect(one.averageRating).toBeNull();
    expect(report.find((r) => r.technicianId === t2.id)!.averageRating).toBeNull();
  });

  it('rounds the average to two decimals and counts feedback', () => {
    const { store, t1 } = buildStore();
    store.insertFeedback({
      requestId: 1,
      requesterId: 1,
      technicianId: t1.id,
      rating: 5,
      comment: null,
    });
    store.insertFeedback({
      requestId: 2,
      requesterId: 1,
      technicianId: t1.id,
      rating: 4,
      comment: null,
    });
    store.insertFeedback({
      requestId: 3,
      requesterId: 1,
      technicianId: t1.id,
      rating: 4,
      comment: null,
    });
    const report = new ReportsService(store).technicianRatings();
    const one = report.find((r) => r.technicianId === t1.id)!;
    expect(one.feedbackCount).toBe(3);
    // (5 + 4 + 4) / 3 = 4.333... -> 4.33
    expect(one.averageRating).toBe(4.33);
  });
});
