import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { UsersService } from '../../users/users.service';
import { AuthenticatedUser } from '../types/authenticated-user';
import { logTrace } from '../utils/lifecycle-trace';

/**
 * Global authentication guard. Verifies the Bearer JWT, loads the user and
 * attaches req.user. Missing, malformed, invalid or expired tokens -> 401.
 * Routes marked @Public() bypass authentication.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    logTrace(request.requestId, 'JwtAuthGuard');

    const authHeader: string | undefined = request.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or malformed Authorization header');
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('Missing access token');
    }

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    const user = this.usersService.findById(payload?.sub);
    if (!user) {
      throw new UnauthorizedException('Token subject no longer exists');
    }

    const authenticated: AuthenticatedUser = {
      id: user.id,
      role: user.role,
      email: user.email,
      fullName: user.fullName,
    };
    request.user = authenticated;
    return true;
  }
}
