import { Inject, Injectable } from '@nestjs/common';
import { FIXFLOW_STORE } from '../storage/storage.tokens';
import { FixFlowStore } from '../storage/fixflow-store.interface';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { Role, RequestStatus } from '../common/enums';

function emptyStatusCounts(): Record<RequestStatus, number> {
  return Object.values(RequestStatus).reduce(
    (acc, status) => ({ ...acc, [status]: 0 }),
    {} as Record<RequestStatus, number>,
  );
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

@Injectable()
export class ReportsService {
  constructor(@Inject(FIXFLOW_STORE) private readonly store: FixFlowStore) {}

  dashboard(user: AuthenticatedUser) {
    const all = this.store.listRequests();

    if (user.role === Role.REQUESTER) {
      const own = all.filter((r) => r.requesterId === user.id);
      return { countsByStatus: this.countByStatus(own) };
    }

    if (user.role === Role.TECHNICIAN) {
      const assigned = all.filter((r) => r.assignedTechnicianId === user.id);
      const countsByStatus = this.countByStatus(assigned);
      const currentWorkload =
        countsByStatus[RequestStatus.ASSIGNED] + countsByStatus[RequestStatus.IN_PROGRESS];
      return { countsByStatus, currentWorkload };
    }

    // Dispatcher: system-wide.
    const countsByStatus = this.countByStatus(all);
    const countsByCategory: Record<string, number> = {};
    for (const category of this.store.listCategories()) {
      countsByCategory[category.name] = all.filter((r) => r.categoryId === category.id).length;
    }
    const technicianWorkloads = this.store.listUsers({ role: Role.TECHNICIAN }).map((tech) => {
      const load = all.filter(
        (r) =>
          r.assignedTechnicianId === tech.id &&
          (r.status === RequestStatus.ASSIGNED || r.status === RequestStatus.IN_PROGRESS),
      ).length;
      return { technicianId: tech.id, fullName: tech.fullName, workload: load };
    });

    return { countsByStatus, countsByCategory, technicianWorkloads };
  }

  technicianRatings() {
    const feedback = this.store.listFeedback();
    return this.store.listUsers({ role: Role.TECHNICIAN }).map((tech) => {
      const own = feedback.filter((f) => f.technicianId === tech.id);
      const feedbackCount = own.length;
      const averageRating =
        feedbackCount === 0
          ? null
          : round2(own.reduce((sum, f) => sum + f.rating, 0) / feedbackCount);
      return {
        technicianId: tech.id,
        fullName: tech.fullName,
        feedbackCount,
        averageRating,
      };
    });
  }

  private countByStatus(requests: { status: RequestStatus }[]): Record<RequestStatus, number> {
    const counts = emptyStatusCounts();
    for (const request of requests) {
      counts[request.status] += 1;
    }
    return counts;
  }
}
