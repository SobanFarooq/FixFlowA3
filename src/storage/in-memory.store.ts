import { Injectable } from '@nestjs/common';
import { Role } from '../common/enums';
import { FixFlowStore } from './fixflow-store.interface';
import { User, NewUser } from './entities/user.entity';
import { Category, NewCategory } from './entities/category.entity';
import { ServiceRequest, NewRequest } from './entities/service-request.entity';
import { Assignment, NewAssignment } from './entities/assignment.entity';
import { StatusHistory, NewHistory } from './entities/status-history.entity';
import { Feedback, NewFeedback } from './entities/feedback.entity';

interface StoreState {
  users: User[];
  categories: Category[];
  requests: ServiceRequest[];
  assignments: Assignment[];
  history: StatusHistory[];
  feedback: Feedback[];
  counters: Record<string, number>;
}

/**
 * Default in-memory FixFlowStore implementation.
 *
 * Concurrency: Node runs JavaScript on a single thread. A check and the write
 * that depends on it run inside one synchronous function (atomic) with no await
 * between them, so no other request can interleave. atomic() snapshots state and
 * restores it if the work throws, so a failed action leaves data unchanged.
 */
@Injectable()
export class InMemoryStore implements FixFlowStore {
  private state: StoreState = this.emptyState();

  private emptyState(): StoreState {
    return {
      users: [],
      categories: [],
      requests: [],
      assignments: [],
      history: [],
      feedback: [],
      counters: {
        user: 0,
        category: 0,
        request: 0,
        assignment: 0,
        history: 0,
        feedback: 0,
      },
    };
  }

  private nextId(key: string): number {
    this.state.counters[key] += 1;
    return this.state.counters[key];
  }

  private now(): string {
    return new Date().toISOString();
  }

  // ---- users ----
  createUser(data: NewUser): User {
    const user: User = { ...data, id: this.nextId('user'), createdAt: this.now() };
    this.state.users.push(user);
    return user;
  }

  findUserById(id: number): User | undefined {
    return this.state.users.find((u) => u.id === id);
  }

  findUserByEmail(email: string): User | undefined {
    const needle = email.trim().toLowerCase();
    return this.state.users.find((u) => u.email.toLowerCase() === needle);
  }

  listUsers(filter?: { role?: Role }): User[] {
    if (!filter?.role) return [...this.state.users];
    return this.state.users.filter((u) => u.role === filter.role);
  }

  // ---- categories ----
  createCategory(data: NewCategory): Category {
    const ts = this.now();
    const category: Category = {
      ...data,
      id: this.nextId('category'),
      createdAt: ts,
      updatedAt: ts,
    };
    this.state.categories.push(category);
    return category;
  }

  updateCategory(id: number, patch: Partial<Category>): Category {
    const category = this.state.categories.find((c) => c.id === id);
    if (!category) throw new Error('Category not found');
    Object.assign(category, patch, { updatedAt: this.now() });
    return category;
  }

  findCategoryById(id: number): Category | undefined {
    return this.state.categories.find((c) => c.id === id);
  }

  findCategoryByName(name: string): Category | undefined {
    const needle = name.trim().toLowerCase();
    return this.state.categories.find((c) => c.name.toLowerCase() === needle);
  }

  listCategories(filter?: { active?: boolean }): Category[] {
    if (filter?.active === undefined) return [...this.state.categories];
    return this.state.categories.filter((c) => c.active === filter.active);
  }

  // ---- requests ----
  insertRequest(data: NewRequest): ServiceRequest {
    const ts = this.now();
    const request: ServiceRequest = {
      ...data,
      id: this.nextId('request'),
      assignedTechnicianId: null,
      resolutionNote: null,
      resolvedByTechnicianId: null,
      createdAt: ts,
      updatedAt: ts,
    };
    this.state.requests.push(request);
    return request;
  }

  updateRequest(id: number, patch: Partial<ServiceRequest>): ServiceRequest {
    const request = this.state.requests.find((r) => r.id === id);
    if (!request) throw new Error('Request not found');
    Object.assign(request, patch);
    return request;
  }

  findRequestById(id: number): ServiceRequest | undefined {
    return this.state.requests.find((r) => r.id === id);
  }

  listRequests(): ServiceRequest[] {
    return [...this.state.requests];
  }

  // ---- assignments ----
  insertAssignment(data: NewAssignment): Assignment {
    const assignment: Assignment = { ...data, id: this.nextId('assignment') };
    this.state.assignments.push(assignment);
    return assignment;
  }

  listAssignmentsByRequest(requestId: number): Assignment[] {
    return this.state.assignments
      .filter((a) => a.requestId === requestId)
      .sort((a, b) => a.id - b.id);
  }

  // ---- history ----
  insertHistory(data: NewHistory): StatusHistory {
    const entry: StatusHistory = {
      ...data,
      id: this.nextId('history'),
      createdAt: this.now(),
    };
    this.state.history.push(entry);
    return entry;
  }

  listHistoryByRequest(requestId: number): StatusHistory[] {
    return this.state.history.filter((h) => h.requestId === requestId).sort((a, b) => a.id - b.id);
  }

  // ---- feedback ----
  insertFeedback(data: NewFeedback): Feedback {
    const entry: Feedback = { ...data, id: this.nextId('feedback'), createdAt: this.now() };
    this.state.feedback.push(entry);
    return entry;
  }

  findFeedbackByRequest(requestId: number): Feedback | undefined {
    return this.state.feedback.find((f) => f.requestId === requestId);
  }

  listFeedback(): Feedback[] {
    return [...this.state.feedback];
  }

  // ---- concurrency + reset ----
  atomic<T>(work: () => T): T {
    const snapshot = structuredClone(this.state);
    try {
      return work();
    } catch (err) {
      this.state = snapshot;
      throw err;
    }
  }

  reset(): void {
    this.state = this.emptyState();
  }
}
