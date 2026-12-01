import { Inject, Injectable, Logger } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { FIXFLOW_STORE } from '../storage/storage.tokens';
import { FixFlowStore } from '../storage/fixflow-store.interface';
import { RequestStatus } from '../common/enums';
import { DEMO_PASSWORD, SEED_CATEGORIES, SEED_USERS, SEED_REQUESTS } from './seed.data';

/**
 * Idempotent seed: resets the store, then inserts demo categories, users,
 * requests (with matching history/assignments) and one closed+feedback request.
 */
@Injectable()
export class SeedService {
  private readonly logger = new Logger('Seed');

  constructor(@Inject(FIXFLOW_STORE) private readonly store: FixFlowStore) {}

  async run(): Promise<{ users: number; categories: number; requests: number }> {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    this.store.reset();

    for (const category of SEED_CATEGORIES) {
      this.store.createCategory({
        name: category.name,
        description: category.description,
        active: true,
      });
    }

    const userIds: number[] = [];
    for (const user of SEED_USERS) {
      const created = this.store.createUser({
        fullName: user.fullName,
        email: user.email,
        passwordHash,
        role: user.role,
        supportedCategoryIds: user.supportedCategoryIds,
      });
      userIds.push(created.id);
    }

    const dispatcherId = userIds[SEED_USERS.length - 1]; // Frank (last user)
    const now = new Date().toISOString();

    for (const seed of SEED_REQUESTS) {
      const requesterId = userIds[seed.requesterIndex];
      const technicianId =
        seed.technicianIndex !== undefined ? userIds[seed.technicianIndex] : null;

      const request = this.store.insertRequest({
        title: seed.title,
        description: seed.description,
        categoryId: seed.categoryId,
        building: seed.building,
        room: seed.room,
        priority: seed.priority,
        status: seed.status,
        requesterId,
      });

      // Creation event.
      this.store.insertHistory({
        requestId: request.id,
        oldStatus: null,
        newStatus: RequestStatus.OPEN,
        actorId: requesterId,
        note: 'Request created',
      });

      const reachedAssigned = [
        RequestStatus.ASSIGNED,
        RequestStatus.IN_PROGRESS,
        RequestStatus.RESOLVED,
        RequestStatus.CLOSED,
      ].includes(seed.status);
      const reachedInProgress = [
        RequestStatus.IN_PROGRESS,
        RequestStatus.RESOLVED,
        RequestStatus.CLOSED,
      ].includes(seed.status);
      const reachedResolved = [RequestStatus.RESOLVED, RequestStatus.CLOSED].includes(seed.status);
      const reachedClosed = seed.status === RequestStatus.CLOSED;

      if (reachedAssigned && technicianId !== null) {
        this.store.updateRequest(request.id, {
          assignedTechnicianId: technicianId,
          updatedAt: now,
        });
        this.store.insertAssignment({
          requestId: request.id,
          technicianId,
          assignedById: dispatcherId,
          assignedAt: now,
          endedAt: null,
        });
        this.store.insertHistory({
          requestId: request.id,
          oldStatus: RequestStatus.OPEN,
          newStatus: RequestStatus.ASSIGNED,
          actorId: dispatcherId,
          note: `Assigned to technician ${technicianId}`,
        });
      }

      if (reachedInProgress && technicianId !== null) {
        this.store.insertHistory({
          requestId: request.id,
          oldStatus: RequestStatus.ASSIGNED,
          newStatus: RequestStatus.IN_PROGRESS,
          actorId: technicianId,
          note: null,
        });
      }

      if (reachedResolved && technicianId !== null) {
        this.store.updateRequest(request.id, {
          resolutionNote: seed.resolutionNote ?? null,
          resolvedByTechnicianId: technicianId,
          updatedAt: now,
        });
        this.store.insertHistory({
          requestId: request.id,
          oldStatus: RequestStatus.IN_PROGRESS,
          newStatus: RequestStatus.RESOLVED,
          actorId: technicianId,
          note: seed.resolutionNote ?? null,
        });
      }

      if (reachedClosed) {
        this.store.insertHistory({
          requestId: request.id,
          oldStatus: RequestStatus.RESOLVED,
          newStatus: RequestStatus.CLOSED,
          actorId: requesterId,
          note: null,
        });
        if (seed.feedbackRating !== undefined && technicianId !== null) {
          this.store.insertFeedback({
            requestId: request.id,
            requesterId,
            technicianId,
            rating: seed.feedbackRating,
            comment: 'Quick and professional repair. Thank you!',
          });
        }
      }
    }

    const summary = {
      users: this.store.listUsers().length,
      categories: this.store.listCategories().length,
      requests: this.store.listRequests().length,
    };
    this.logger.log(
      `Seed complete: ${summary.categories} categories, ${summary.users} users, ${summary.requests} requests`,
    );
    return summary;
  }
}
