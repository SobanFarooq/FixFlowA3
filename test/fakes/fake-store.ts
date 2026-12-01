import { Role } from '../../src/common/enums';
import { FixFlowStore } from '../../src/storage/fixflow-store.interface';
import { User, NewUser } from '../../src/storage/entities/user.entity';
import { Category, NewCategory } from '../../src/storage/entities/category.entity';
import { ServiceRequest, NewRequest } from '../../src/storage/entities/service-request.entity';
import { Assignment, NewAssignment } from '../../src/storage/entities/assignment.entity';
import { StatusHistory, NewHistory } from '../../src/storage/entities/status-history.entity';
import { Feedback, NewFeedback } from '../../src/storage/entities/feedback.entity';

/**
 * A deliberately tiny SECOND implementation of FixFlowStore used to prove the
 * business services depend only on the FIXFLOW_STORE token, not on InMemoryStore.
 * It uses plain arrays and a Map, and starts ids at 1000 so tests can tell it apart.
 */
export class FakeStore implements FixFlowStore {
  private users: User[] = [];
  private categories: Category[] = [];
  private requests: ServiceRequest[] = [];
  private assignments: Assignment[] = [];
  private history: StatusHistory[] = [];
  private feedback: Feedback[] = [];
  private counters: Record<string, number> = {
    user: 1000,
    category: 1000,
    request: 1000,
    assignment: 1000,
    history: 1000,
    feedback: 1000,
  };

  private next(key: string): number {
    this.counters[key] += 1;
    return this.counters[key];
  }
  private now(): string {
    return new Date().toISOString();
  }

  createUser(data: NewUser): User {
    const u: User = { ...data, id: this.next('user'), createdAt: this.now() };
    this.users.push(u);
    return u;
  }
  findUserById(id: number): User | undefined {
    return this.users.find((u) => u.id === id);
  }
  findUserByEmail(email: string): User | undefined {
    return this.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }
  listUsers(filter?: { role?: Role }): User[] {
    return filter?.role ? this.users.filter((u) => u.role === filter.role) : [...this.users];
  }

  createCategory(data: NewCategory): Category {
    const ts = this.now();
    const c: Category = { ...data, id: this.next('category'), createdAt: ts, updatedAt: ts };
    this.categories.push(c);
    return c;
  }
  updateCategory(id: number, patch: Partial<Category>): Category {
    const c = this.categories.find((x) => x.id === id);
    if (!c) throw new Error('Category not found');
    Object.assign(c, patch, { updatedAt: this.now() });
    return c;
  }
  findCategoryById(id: number): Category | undefined {
    return this.categories.find((c) => c.id === id);
  }
  findCategoryByName(name: string): Category | undefined {
    return this.categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
  }
  listCategories(filter?: { active?: boolean }): Category[] {
    return filter?.active === undefined
      ? [...this.categories]
      : this.categories.filter((c) => c.active === filter.active);
  }

  insertRequest(data: NewRequest): ServiceRequest {
    const ts = this.now();
    const r: ServiceRequest = {
      ...data,
      id: this.next('request'),
      assignedTechnicianId: null,
      resolutionNote: null,
      resolvedByTechnicianId: null,
      createdAt: ts,
      updatedAt: ts,
    };
    this.requests.push(r);
    return r;
  }
  updateRequest(id: number, patch: Partial<ServiceRequest>): ServiceRequest {
    const r = this.requests.find((x) => x.id === id);
    if (!r) throw new Error('Request not found');
    Object.assign(r, patch);
    return r;
  }
  findRequestById(id: number): ServiceRequest | undefined {
    return this.requests.find((r) => r.id === id);
  }
  listRequests(): ServiceRequest[] {
    return [...this.requests];
  }

  insertAssignment(data: NewAssignment): Assignment {
    const a: Assignment = { ...data, id: this.next('assignment') };
    this.assignments.push(a);
    return a;
  }
  listAssignmentsByRequest(requestId: number): Assignment[] {
    return this.assignments.filter((a) => a.requestId === requestId);
  }

  insertHistory(data: NewHistory): StatusHistory {
    const h: StatusHistory = { ...data, id: this.next('history'), createdAt: this.now() };
    this.history.push(h);
    return h;
  }
  listHistoryByRequest(requestId: number): StatusHistory[] {
    return this.history.filter((h) => h.requestId === requestId);
  }

  insertFeedback(data: NewFeedback): Feedback {
    const f: Feedback = { ...data, id: this.next('feedback'), createdAt: this.now() };
    this.feedback.push(f);
    return f;
  }
  findFeedbackByRequest(requestId: number): Feedback | undefined {
    return this.feedback.find((f) => f.requestId === requestId);
  }
  listFeedback(): Feedback[] {
    return [...this.feedback];
  }

  atomic<T>(work: () => T): T {
    return work();
  }
  reset(): void {
    this.users = [];
    this.categories = [];
    this.requests = [];
    this.assignments = [];
    this.history = [];
    this.feedback = [];
    this.counters = {
      user: 1000,
      category: 1000,
      request: 1000,
      assignment: 1000,
      history: 1000,
      feedback: 1000,
    };
  }
}
