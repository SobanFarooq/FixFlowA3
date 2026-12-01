import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Mark a route as public so JwtAuthGuard lets it through.
 * Example: @Public() on register/login.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
