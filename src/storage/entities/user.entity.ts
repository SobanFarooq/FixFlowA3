import { Role } from '../../common/enums';

export interface User {
  id: number;
  fullName: string;
  email: string;
  passwordHash: string;
  role: Role;
  supportedCategoryIds: number[];
  createdAt: string;
}

export type NewUser = Omit<User, 'id' | 'createdAt'>;
