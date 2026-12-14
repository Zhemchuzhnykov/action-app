/**
 * =============================================================================
 *  GUARD: decides whether a request may reach the handler
 * =============================================================================
 * A guard is a class implementing `CanActivate`. NestJS calls canActivate()
 * before the handler (after middleware, before interceptors and pipes):
 *   - return true  -> continue,
 *   - return false -> NestJS answers 403 Forbidden,
 *   - throw        -> that exception is answered (401 here).
 *
 * Registered GLOBALLY in the gateways with the APP_GUARD token
 * (`{ provide: APP_GUARD, useClass: JwtAuthGuard }` in app.module.ts), so every
 * route is protected unless it is marked @Public(). "Secure by default" is
 * safer than remembering to protect each new route.
 *
 * The gateway verifies tokens itself (no call to auth-service per request):
 * a JWT is signed, so checking the signature is enough to trust its contents.
 */
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AuthUser, JwtPayload } from '@app/contracts';
import { IS_PUBLIC_KEY } from './decorators';

export function extractBearerToken(header: string | undefined): string | undefined {
  const [scheme, token] = (header ?? '').split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : undefined;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  // Both dependencies are injected by type: Reflector is provided by
  // @nestjs/core everywhere; JwtService comes from JwtModule (JwtSharedModule).
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') {
      return true; // this guard protects HTTP routes only
    }

    // getAllAndOverride: look at the handler first, then at the controller
    // class, and return the first value found. So @Public() works on both.
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const token = extractBearerToken(request.headers.authorization);

    if (isPublic) {
      // "Optional authentication": a public route still learns who is calling
      // when a valid token is sent (e.g. an owner viewing a pending casting).
      if (token) {
        request.user = await this.verify(token).catch(() => undefined);
      }
      return true;
    }

    if (!token) {
      throw new UnauthorizedException('Missing "Authorization: Bearer <token>" header');
    }
    try {
      // Attach the identity to the request; @CurrentUser() reads it later.
      request.user = await this.verify(token);
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }

  private async verify(token: string): Promise<AuthUser> {
    const payload = await this.jwt.verifyAsync<JwtPayload>(token);
    return { id: payload.sub, email: payload.email, role: payload.role };
  }
}
