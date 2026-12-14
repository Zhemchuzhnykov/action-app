import { Body, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import { BlockUserDto, ModerationPatterns, ServiceName } from '@app/contracts';
import { AdminController } from '../admin-controller.decorator';

@AdminController('users')
export class UsersAdminController {
  constructor(
    @InjectServiceClient(ServiceName.MODERATION) private readonly moderation: ServiceClient,
  ) {}

  /**
   * Blocking is owned by moderation-service, which publishes USER_BLOCKED;
   * auth-service (no more logins) and messaging-service react to that event.
   */
  @Post(':id/block')
  @HttpCode(200)
  @ApiOperation({ summary: 'Block a user (scam, abuse)' })
  block(
    @CurrentUser('id') adminId: string,
    @Param('id', ParseUUIDPipe) userId: string,
    @Body() dto: BlockUserDto,
  ) {
    return this.moderation.send(ModerationPatterns.BLOCK_USER, {
      adminId,
      userId,
      reason: dto.reason,
    });
  }
}
