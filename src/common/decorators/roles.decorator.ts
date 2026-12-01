import { SetMetadata } from '@nestjs/common';
import { Role } from '../enums';

export const ROLES_KEY = 'roles';

/**
 * Declare which roles may call a route. Enforced by RolesGuard.
 * Example: @Roles(Role.DISPATCHER)
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
