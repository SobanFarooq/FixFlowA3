import { Role } from '../common/enums';
import { User, NewUser } from './entities/user.entity';
import { Category, NewCategory } from './entities/category.entity';
import { ServiceRequest, NewRequest } from './entities/service-request.entity';
import { Assignment, NewAssignment } from './entities/assignment.entity';
import { StatusHistory, NewHistory } from './entities/status-history.entity';
import { Feedback, NewFeedback } from './entities/feedback.entity';

/**
 * Typed storage contract. Business services depend only on this interface,
 * injected under the FIXFLOW_STORE token.
 *
 * Every check-then-write sequence must run inside atomic() so limits and status
 * transitions cannot be bypassed by concurrent requests in the single-process demo.
 */
export interface FixFlowStore {
  // users
  createUser(data: NewUser): User;
  findUserById(id: number): User | undefined;
  findUserByEmail(email: string): User | undefined;
  listUsers(filter?: { role?: Role }): User[];

  // categories
  createCategory(data: NewCategory): Category;
  updateCategory(id: number, patch: Partial<Category>): Category;
  findCategoryById(id: number): Category | undefined;
  findCategoryByName(name: string): Category | undefined;
  listCategories(filter?: { active?: boolean }): Category[];

  // requests
  insertRequest(data: NewRequest): ServiceRequest;
  updateRequest(id: number, patch: Partial<ServiceRequest>): ServiceRequest;
  findRequestById(id: number): ServiceRequest | undefined;
  listRequests(): ServiceRequest[];

  // assignments
  insertAssignment(data: NewAssignment): Assignment;
  listAssignmentsByRequest(requestId: number): Assignment[];

  // history
  insertHistory(data: NewHistory): StatusHistory;
  listHistoryByRequest(requestId: number): StatusHistory[];

  // feedback
  insertFeedback(data: NewFeedback): Feedback;
  findFeedbackByRequest(requestId: number): Feedback | undefined;
  listFeedback(): Feedback[];

  // concurrency + reset
  atomic<T>(work: () => T): T;
  reset(): void;
}
