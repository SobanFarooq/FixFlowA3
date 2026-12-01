import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { FIXFLOW_STORE } from '../storage/storage.tokens';
import { FixFlowStore } from '../storage/fixflow-store.interface';
import { ServiceRequest } from '../storage/entities/service-request.entity';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { Role, RequestStatus, isActiveStatus } from '../common/enums';
import { RequestAccessPolicy } from './request-access.policy';
import { canTransition } from './request-transitions';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { ListRequestsQueryDto } from './dto/list-requests-query.dto';

export const MAX_ACTIVE_REQUESTS = 5;

export interface PaginatedResult {
  items: ServiceRequest[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface RequestDetails {
  request: ServiceRequest;
  assignment: ReturnType<FixFlowStore['listAssignmentsByRequest']>[number] | null;
  history: ReturnType<FixFlowStore['listHistoryByRequest']>;
}

@Injectable()
export class RequestsService {
  constructor(
    @Inject(FIXFLOW_STORE) private readonly store: FixFlowStore,
    private readonly access: RequestAccessPolicy,
  ) {}

  create(user: AuthenticatedUser, dto: CreateRequestDto): ServiceRequest {
    return this.store.atomic(() => {
      const category = this.store.findCategoryById(dto.categoryId);
      if (!category) {
        throw new NotFoundException('Category not found');
      }
      if (!category.active) {
        throw new ConflictException('Category is inactive and cannot accept new requests');
      }
      const activeCount = this.store
        .listRequests()
        .filter((r) => r.requesterId === user.id && isActiveStatus(r.status)).length;
      if (activeCount >= MAX_ACTIVE_REQUESTS) {
        throw new ConflictException(`Active request limit reached (max ${MAX_ACTIVE_REQUESTS})`);
      }
      const request = this.store.insertRequest({
        title: dto.title,
        description: dto.description,
        categoryId: dto.categoryId,
        building: dto.building,
        room: dto.room,
        priority: dto.priority,
        status: RequestStatus.OPEN,
        requesterId: user.id,
      });
      this.store.insertHistory({
        requestId: request.id,
        oldStatus: null,
        newStatus: RequestStatus.OPEN,
        actorId: user.id,
        note: 'Request created',
      });
      return request;
    });
  }

  list(user: AuthenticatedUser, query: ListRequestsQueryDto): PaginatedResult {
    let scoped = this.store.listRequests();

    if (user.role === Role.REQUESTER) {
      scoped = scoped.filter((r) => r.requesterId === user.id);
    } else if (user.role === Role.TECHNICIAN) {
      scoped = scoped.filter((r) => r.assignedTechnicianId === user.id);
    }

    if (query.search) {
      const needle = query.search.toLowerCase();
      scoped = scoped.filter((r) => r.title.toLowerCase().includes(needle));
    }
    if (query.categoryId !== undefined) {
      scoped = scoped.filter((r) => r.categoryId === query.categoryId);
    }
    if (query.status !== undefined) {
      scoped = scoped.filter((r) => r.status === query.status);
    }
    if (query.priority !== undefined) {
      scoped = scoped.filter((r) => r.priority === query.priority);
    }

    scoped.sort((a, b) => {
      if (a.createdAt === b.createdAt) return b.id - a.id;
      return b.createdAt.localeCompare(a.createdAt);
    });

    const totalItems = scoped.length;
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const totalPages = Math.ceil(totalItems / limit);
    const start = (page - 1) * limit;
    const items = scoped.slice(start, start + limit);

    return { items, pagination: { page, limit, totalItems, totalPages } };
  }

  getDetails(user: AuthenticatedUser, id: number): RequestDetails {
    const request = this.store.findRequestById(id);
    if (!request) {
      throw new NotFoundException('Request not found');
    }
    this.access.assertCanView(user, request);

    const assignments = this.store.listAssignmentsByRequest(id);
    const current = assignments.find((a) => a.endedAt === null) ?? null;
    const history = this.store.listHistoryByRequest(id);
    return { request, assignment: current, history };
  }

  edit(user: AuthenticatedUser, id: number, dto: UpdateRequestDto): ServiceRequest {
    return this.store.atomic(() => {
      const request = this.store.findRequestById(id);
      if (!request) {
        throw new NotFoundException('Request not found');
      }
      this.access.assertOwner(user, request);
      if (request.status !== RequestStatus.OPEN) {
        throw new ConflictException('Only OPEN requests can be edited');
      }
      if (dto.categoryId !== undefined && dto.categoryId !== request.categoryId) {
        const category = this.store.findCategoryById(dto.categoryId);
        if (!category) {
          throw new NotFoundException('Category not found');
        }
        if (!category.active) {
          throw new ConflictException('Category is inactive');
        }
      }
      const patch: Partial<ServiceRequest> = { updatedAt: new Date().toISOString() };
      if (dto.title !== undefined) patch.title = dto.title;
      if (dto.description !== undefined) patch.description = dto.description;
      if (dto.categoryId !== undefined) patch.categoryId = dto.categoryId;
      if (dto.building !== undefined) patch.building = dto.building;
      if (dto.room !== undefined) patch.room = dto.room;
      if (dto.priority !== undefined) patch.priority = dto.priority;
      return this.store.updateRequest(id, patch);
    });
  }

  cancel(user: AuthenticatedUser, id: number): ServiceRequest {
    return this.store.atomic(() => {
      const request = this.store.findRequestById(id);
      if (!request) {
        throw new NotFoundException('Request not found');
      }
      this.access.assertOwner(user, request);
      if (!canTransition(request.status, RequestStatus.CANCELLED)) {
        throw new ConflictException(`Cannot cancel a request in status ${request.status}`);
      }
      const updated = this.store.updateRequest(id, {
        status: RequestStatus.CANCELLED,
        updatedAt: new Date().toISOString(),
      });
      this.store.insertHistory({
        requestId: id,
        oldStatus: request.status,
        newStatus: RequestStatus.CANCELLED,
        actorId: user.id,
        note: null,
      });
      return updated;
    });
  }
}
