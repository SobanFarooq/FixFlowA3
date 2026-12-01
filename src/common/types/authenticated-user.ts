import { Role } from '../enums';

export interface AuthenticatedUser {
  id: number;
  role: Role;
  email: string;
  fullName: string;
}
