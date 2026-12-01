import { Inject, Injectable } from '@nestjs/common';
import { Role } from '../common/enums';
import { FIXFLOW_STORE } from '../storage/storage.tokens';
import { FixFlowStore } from '../storage/fixflow-store.interface';
import { User, NewUser } from '../storage/entities/user.entity';

export type SafeUser = Omit<User, 'passwordHash'>;

/**
 * User persistence and safe projection. Holds no per-request state.
 */
@Injectable()
export class UsersService {
  constructor(@Inject(FIXFLOW_STORE) private readonly store: FixFlowStore) {}

  create(data: NewUser): User {
    return this.store.createUser(data);
  }

  findById(id: number): User | undefined {
    return this.store.findUserById(id);
  }

  findByEmail(email: string): User | undefined {
    return this.store.findUserByEmail(email);
  }

  listTechnicians(): User[] {
    return this.store.listUsers({ role: Role.TECHNICIAN });
  }

  toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      supportedCategoryIds: user.supportedCategoryIds,
      createdAt: user.createdAt,
    };
  }
}
