/**
 * COMPOSED DECORATOR with applyDecorators().
 *
 * Every admin controller needs the same four class decorators. Instead of
 * repeating them (and one day forgetting @Roles on a new controller, which
 * would open it to every logged-in user), we bundle them into one:
 *
 *   @AdminController('moderation')   ===   @Controller('moderation')
 *                                          @Roles([UserRole.ADMIN])
 *                                          @ApiBearerAuth()
 *                                          @ApiTags('moderation')
 *
 * applyDecorators() works for class, method and property decorators alike.
 */
import { applyDecorators, Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '@app/common';
import { UserRole } from '@app/contracts';

export function AdminController(path: string): ClassDecorator {
  return applyDecorators(Controller(path), Roles([UserRole.ADMIN]), ApiBearerAuth(), ApiTags(path));
}
