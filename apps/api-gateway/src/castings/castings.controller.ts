/**
 * Casting calls: create (directors/producers), browse (anyone), close (owner).
 *
 * New here:
 *  - @Roles([...]) on a handler: RolesGuard rejects other roles with 403.
 *  - @Query() dto: query-string parameters validated and converted to numbers.
 *  - ParseUUIDPipe: a BUILT-IN PIPE bound to one parameter. It rejects
 *    /castings/not-a-uuid with 400 before the handler runs.
 *  - @CurrentUser('id'): our parameter decorator, injects only the user id.
 */
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, Public, Roles, ServiceClient } from '@app/common';
import {
  CastingsPatterns,
  CreateCastingDto,
  ListCastingsQueryDto,
  ServiceName,
  UserRole,
  type AuthUser,
  type Casting,
  type Paginated,
} from '@app/contracts';

/** Roles that publish opportunities. */
export const OPPORTUNITY_OWNER_ROLES = [
  UserRole.DIRECTOR,
  UserRole.PRODUCER,
  UserRole.SCREENWRITER,
  UserRole.ADMIN,
];

@ApiTags('castings')
@ApiBearerAuth()
@Controller('castings')
export class CastingsController {
  constructor(
    @InjectServiceClient(ServiceName.CASTINGS) private readonly castings: ServiceClient,
  ) {}

  @Post()
  @Roles(OPPORTUNITY_OWNER_ROLES)
  @ApiOperation({ summary: 'Create a casting call (it goes to moderation first)' })
  create(@CurrentUser('id') ownerId: string, @Body() dto: CreateCastingDto): Promise<Casting> {
    return this.castings.send(CastingsPatterns.CREATE, { ownerId, data: dto });
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Browse published castings' })
  list(@Query() query: ListCastingsQueryDto): Promise<Paginated<Casting>> {
    return this.castings.send(CastingsPatterns.LIST, query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get one casting (owners also see their pending ones)' })
  get(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() viewer: AuthUser | undefined,
  ): Promise<Casting> {
    return this.castings.send(CastingsPatterns.GET, { id, viewer });
  }

  @Patch(':id/close')
  @ApiOperation({ summary: 'Close a casting you own' })
  close(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') requesterId: string,
  ): Promise<Casting> {
    return this.castings.send(CastingsPatterns.CLOSE, { id, requesterId });
  }
}
