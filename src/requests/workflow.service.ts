import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { FIXFLOW_STORE } from '../storage/storage.tokens';
import { FixFlowStore } from '../storage/fixflow-store.interface';
import { ServiceRequest } from '../storage/entities/service-request.entity';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { Role, RequestStatus, isActiveStatus } from '../common/enums';
import { RequestAccessPolicy } from './request-access.policy';
import { canTransition } from './request-transitions';
import { MAX_ACTIVE_REQUESTS } from './requests.service';

export const MAX_TECHNICIAN_JOBS = 3;

@Injectable()
export class WorkflowService {
  constructor(
    @Inject(FIXFLOW_STORE) private readonly store: FixFlowStore,
    private readonly access: RequestAccessPolicy,
  ) {}

  assign(user: AuthenticatedUser, requestId: number, technicianId: number): ServiceRequest {
    return this.store.atomic(() => {
      const request = this.store.findRequestById(requestId);
      if (!request) {
        throw new NotFoundException('Request not found');
      }
      if (!canTransition(request.status, RequestStatus.ASSIGNED)) {
        throw new ConflictException(`Cannot assign a request in status ${request.status}`);
      }
      const technician = this.store.findUserById(technicianId);
      if (!technician || technician.role !== Role.TECHNICIAN) {
        throw new NotFoundException('Technician not found');
      }
      if (!technician.supportedCategoryIds.includes(request.categoryId)) {
        throw new ConflictException('Technician does not support this request category');
      }
      const load = this.store
        .listRequests()
        .filter(
          (r) =>
            r.assignedTechnicianId === technicianId &&
            (r.status === RequestStatus.ASSIGNED || r.status === RequestStatus.IN_PROGRESS),
        ).length;
      if (load >= MAX_TECHNICIAN_JOBS) {
        throw new ConflictException(`Technician already has ${MAX_TECHNICIAN_JOBS} active jobs`);
      }

      const now = new Date().toISOString();
      const updated = this.store.updateRequest(requestId, {
        status: RequestStatus.ASSIGNED,
        assignedTechnicianId: technicianId,
        updatedAt: now,
      });
      this.store.insertAssignment({
        requestId,
        technicianId,
        assignedById: user.id,
        assignedAt: now,
        endedAt: null,
      });
      this.store.insertHistory({
        requestId,
        oldStatus: request.status,
        newStatus: RequestStatus.ASSIGNED,
        actorId: user.id,
        note: `Assigned to technician ${technicianId}`,
      });
      return updated;
    });
  }

  start(user: AuthenticatedUser, requestId: number): ServiceRequest {
    return this.store.atomic(() => {
      const request = this.store.findRequestById(requestId);
      if (!request) {
        throw new NotFoundException('Request not found');
      }
      this.access.assertAssignedTechnician(user, request);
      if (!canTransition(request.status, RequestStatus.IN_PROGRESS)) {
        throw new ConflictException(`Cannot start a request in status ${request.status}`);
      }
      const updated = this.store.updateRequest(requestId, {
        status: RequestStatus.IN_PROGRESS,
        updatedAt: new Date().toISOString(),
      });
      this.store.insertHistory({
        requestId,
        oldStatus: request.status,
        newStatus: RequestStatus.IN_PROGRESS,
        actorId: user.id,
        note: null,
      });
      return updated;
    });
  }

  resolve(user: AuthenticatedUser, requestId: number, resolutionNote: string): ServiceRequest {
    return this.store.atomic(() => {
      const request = this.store.findRequestById(requestId);
      if (!request) {
        throw new NotFoundException('Request not found');
      }
      this.access.assertAssignedTechnician(user, request);
      if (!canTransition(request.status, RequestStatus.RESOLVED)) {
        throw new ConflictException(`Cannot resolve a request in status ${request.status}`);
      }
      const updated = this.store.updateRequest(requestId, {
        status: RequestStatus.RESOLVED,
        resolutionNote,
        resolvedByTechnicianId: user.id,
        updatedAt: new Date().toISOString(),
      });
      this.store.insertHistory({
        requestId,
        oldStatus: request.status,
        newStatus: RequestStatus.RESOLVED,
        actorId: user.id,
        note: resolutionNote,
      });
      return updated;
    });
  }

  close(user: AuthenticatedUser, requestId: number): ServiceRequest {
    return this.store.atomic(() => {
      const request = this.store.findRequestById(requestId);
      if (!request) {
        throw new NotFoundException('Request not found');
      }
      this.access.assertOwner(user, request);
      if (!canTransition(request.status, RequestStatus.CLOSED)) {
        throw new ConflictException(`Cannot close a request in status ${request.status}`);
      }
      const updated = this.store.updateRequest(requestId, {
        status: RequestStatus.CLOSED,
        updatedAt: new Date().toISOString(),
      });
      this.store.insertHistory({
        requestId,
        oldStatus: request.status,
        newStatus: RequestStatus.CLOSED,
        actorId: user.id,
        note: null,
      });
      return updated;
    });
  }

  reopen(user: AuthenticatedUser, requestId: number, reason: string): ServiceRequest {
    return this.store.atomic(() => {
      const request = this.store.findRequestById(requestId);
      if (!request) {
        throw new NotFoundException('Request not found');
      }
      this.access.assertOwner(user, request);
      if (!canTransition(request.status, RequestStatus.OPEN)) {
        throw new ConflictException(`Cannot reopen a request in status ${request.status}`);
      }
      const activeCount = this.store
        .listRequests()
        .filter((r) => r.requesterId === user.id && isActiveStatus(r.status)).length;
      if (activeCount >= MAX_ACTIVE_REQUESTS) {
        throw new ConflictException(`Active request limit reached (max ${MAX_ACTIVE_REQUESTS})`);
      }

      const current = this.store
        .listAssignmentsByRequest(requestId)
        .find((a) => a.endedAt === null);
      if (current) {
        current.endedAt = new Date().toISOString();
      }
      const updated = this.store.updateRequest(requestId, {
        status: RequestStatus.OPEN,
        assignedTechnicianId: null,
        resolutionNote: null,
        updatedAt: new Date().toISOString(),
      });
      this.store.insertHistory({
        requestId,
        oldStatus: request.status,
        newStatus: RequestStatus.OPEN,
        actorId: user.id,
        note: reason,
      });
      return updated;
    });
  }
}
