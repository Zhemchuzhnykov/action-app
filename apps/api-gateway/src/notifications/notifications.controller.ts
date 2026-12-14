import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import {
  NotificationPatterns,
  ServiceName,
  UpdateNotificationPreferencesDto,
  type Notification,
  type NotificationPreferences,
} from '@app/contracts';

class ListNotificationsQueryDto {
  // @Transform runs custom conversion code: the query string "true" -> true.
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  unreadOnly?: boolean;
}

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(
    @InjectServiceClient(ServiceName.NOTIFICATION) private readonly notifications: ServiceClient,
  ) {}

  @Get()
  list(
    @CurrentUser('id') userId: string,
    @Query() q: ListNotificationsQueryDto,
  ): Promise<Notification[]> {
    return this.notifications.send(NotificationPatterns.LIST, { userId, unreadOnly: q.unreadOnly });
  }

  @Get('preferences')
  preferences(@CurrentUser('id') userId: string): Promise<NotificationPreferences> {
    return this.notifications.send(NotificationPatterns.GET_PREFERENCES, { userId });
  }

  @Put('preferences')
  updatePreferences(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateNotificationPreferencesDto,
  ): Promise<NotificationPreferences> {
    return this.notifications.send(NotificationPatterns.UPDATE_PREFERENCES, { userId, data: dto });
  }

  @Patch(':id/read')
  markRead(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Notification> {
    return this.notifications.send(NotificationPatterns.MARK_READ, { userId, id });
  }
}
