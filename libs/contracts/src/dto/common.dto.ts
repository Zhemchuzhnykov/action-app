/**
 * =============================================================================
 *  DTOs (Data Transfer Objects): how NestJS validates incoming data
 * =============================================================================
 * A DTO is a CLASS that describes the shape of incoming data. NestJS uses it in
 * three ways at once:
 *
 *  1. TYPE: TypeScript checks your code against it.
 *
 *  2. VALIDATION: the API gateway registers a global `ValidationPipe`
 *     (apps/api-gateway/src/main.ts). A "pipe" runs BEFORE the route handler
 *     and can transform or reject its arguments. ValidationPipe looks at the
 *     parameter's type (`@Body() dto: CreateCastingDto`), turns the plain JSON
 *     into an instance of that class (class-transformer), then checks the
 *     class-validator decorators below (@IsString, @Min...). If a check fails,
 *     the handler never runs and the client gets "400 Bad Request" with details.
 *     This only works with CLASSES: interfaces disappear when TypeScript is
 *     compiled, so NestJS could not see them at runtime.
 *
 *  3. DOCUMENTATION: @ApiProperty / @ApiPropertyOptional come from
 *     @nestjs/swagger. SwaggerModule reads them to build the OpenAPI document
 *     shown at http://localhost:3000/docs.
 *
 * (Nest also offers a Swagger "CLI plugin" that adds @ApiProperty for you at
 * compile time, but it does not run with the fast rspack builder this monorepo
 * uses, so the decorators are written by hand, which is clearer when learning.)
 */
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  // Query-string values always arrive as strings ("20"). @Type(() => Number)
  // tells class-transformer to convert them when ValidationPipe has
  // `transform: true`, so @IsInt() then sees the number 20.
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;
}
