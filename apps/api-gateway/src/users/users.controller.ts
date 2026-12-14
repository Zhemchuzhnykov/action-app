/**
 * Route ORDER matters with path parameters: 'me/profile' is declared before
 * ':id/profile', otherwise Express would treat "me" as an :id (and
 * ParseUUIDPipe would reject it).
 */
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, Public, ServiceClient } from '@app/common';
import { ServiceName, UpdateProfileDto, UsersPatterns, type UserProfile } from '@app/contracts';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(@InjectServiceClient(ServiceName.USERS) private readonly users: ServiceClient) {}

  @Get('me/profile')
  @ApiOperation({ summary: 'My profile (with completeness score)' })
  myProfile(@CurrentUser('id') userId: string): Promise<UserProfile> {
    return this.users.send(UsersPatterns.GET_PROFILE, { userId });
  }

  @Patch('me/profile')
  @ApiOperation({ summary: 'Update my profile' })
  updateMyProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserProfile> {
    return this.users.send(UsersPatterns.UPDATE_PROFILE, { userId, data: dto });
  }

  @Public()
  @Get(':id/profile')
  @ApiOperation({ summary: 'Public profile of a user' })
  profile(@Param('id', ParseUUIDPipe) userId: string): Promise<UserProfile> {
    return this.users.send(UsersPatterns.GET_PROFILE, { userId });
  }
}
