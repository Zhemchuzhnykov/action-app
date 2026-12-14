/**
 * =============================================================================
 *  CUSTOM DECORATORS for authentication and authorization
 * =============================================================================
 * Decorators in NestJS often do nothing but attach METADATA to a class or
 * method. Other parts of the framework (guards, interceptors) read it later
 * with the `Reflector` service. This is how @Public() and @Roles() work: the
 * guards in this folder look for that metadata on each request.
 */
import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthUser, UserRole } from '@app/contracts';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a route (or a whole controller) as reachable without a token.
 * SetMetadata(key, value) is the classic way to create a metadata decorator.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/**
 * @Roles([UserRole.DIRECTOR, UserRole.PRODUCER]) - only these roles may call
 * the route. Reflector.createDecorator() is the newer, type-safe alternative
 * to SetMetadata: the decorator object itself is used as the metadata key, so
 * `reflector.get(Roles, handler)` returns a typed `UserRole[]`.
 */
export const Roles = Reflector.createDecorator<UserRole[]>();

/**
 * PARAMETER DECORATOR: @CurrentUser() injects request.user (set by
 * JwtAuthGuard) into a handler parameter; @CurrentUser('id') injects one field.
 *
 *   @Get('me') me(@CurrentUser() user: AuthUser) { ... }
 *
 * createParamDecorator receives `data` (the decorator argument) and the
 * ExecutionContext, from which we get the underlying HTTP request.
 */
export const CurrentUser = createParamDecorator(
  (field: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user?: AuthUser }>();
    return field ? request.user?.[field] : request.user;
  },
);
