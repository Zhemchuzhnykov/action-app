/**
 * RolesGuard: role-based access control (RBAC).
 *
 * Runs after JwtAuthGuard (global guards run in the order they are
 * registered), so request.user is already set. Reads the @Roles([...])
 * metadata and compares it with the user's role.
 */
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthUser } from '@app/contracts';
import { Roles } from './decorators';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') {
      return true;
    }
    const requiredRoles = this.reflector.getAllAndOverride(Roles, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true; // no @Roles() -> any authenticated user
    }
    const user = context.switchToHttp().getRequest<{ user?: AuthUser }>().user;
    if (!user || !requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        `This action requires one of the roles: ${requiredRoles.join(', ')}`,
      );
    }
    return true;
  }
}
