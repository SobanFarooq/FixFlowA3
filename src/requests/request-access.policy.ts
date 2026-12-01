import { ForbiddenException } from '@nestjs/common';
import { Role } from '../common/enums';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { ServiceRequest } from '../storage/entities/service-request.entity';

/**
 * Single place for record-level authorization (ownership / assignment).
 * Role checks live in guards (@Roles); these are the finer "is this YOUR record"
 * rules that must run inside services, after the record has been loaded.
 */
export class RequestAccessPolicy {
  /** Requester may act only on their own request. */
  assertOwner(user: AuthenticatedUser, request: ServiceRequest): void {
    if (user.role !== Role.REQUESTER || request.requesterId !== user.id) {
      throw new ForbiddenException('You do not have access to this request');
    }
  }

  /** Only the assigned technician may act on the request. */
  assertAssignedTechnician(user: AuthenticatedUser, request: ServiceRequest): void {
    if (
      user.role !== Role.TECHNICIAN ||
      request.assignedTechnicianId === null ||
      request.assignedTechnicianId !== user.id
    ) {
      throw new ForbiddenException('You are not the assigned technician for this request');
    }
  }

  /**
   * Whether the user may view this request at all.
   * Dispatcher: any. Requester: own. Technician: currently assigned to them.
   */
  canView(user: AuthenticatedUser, request: ServiceRequest): boolean {
    if (user.role === Role.DISPATCHER) return true;
    if (user.role === Role.REQUESTER) return request.requesterId === user.id;
    if (user.role === Role.TECHNICIAN) {
      return request.assignedTechnicianId === user.id;
    }
    return false;
  }

  assertCanView(user: AuthenticatedUser, request: ServiceRequest): void {
    if (!this.canView(user, request)) {
      throw new ForbiddenException('You do not have access to this request');
    }
  }
}
