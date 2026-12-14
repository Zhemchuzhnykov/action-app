import { Body, Get, Param, ParseEnumPipe, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import {
  ModerationDecisionDto,
  ModerationItemStatus,
  ModerationPatterns,
  ServiceName,
  type ModerationItem,
  type Report,
} from '@app/contracts';
import { AdminController } from '../admin-controller.decorator';

@AdminController('moderation')
export class ModerationAdminController {
  constructor(
    @InjectServiceClient(ServiceName.MODERATION) private readonly moderation: ServiceClient,
  ) {}

  /**
   * ParseEnumPipe validates a single query value against an enum.
   * `new ParseEnumPipe(Enum, { optional: true })` lets the parameter be absent.
   */
  @Get('queue')
  @ApiOperation({ summary: 'Review queue (castings flagged by the scam detector or reports)' })
  @ApiQuery({ name: 'status', enum: ModerationItemStatus, required: false })
  queue(
    @Query('status', new ParseEnumPipe(ModerationItemStatus, { optional: true }))
    status?: ModerationItemStatus,
  ): Promise<ModerationItem[]> {
    return this.moderation.send(ModerationPatterns.QUEUE, { status });
  }

  @Post('queue/:id/decision')
  @ApiOperation({ summary: 'Approve or reject a queued item (publishes or rejects the casting)' })
  decide(
    @CurrentUser('id') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModerationDecisionDto,
  ): Promise<ModerationItem> {
    return this.moderation.send(ModerationPatterns.DECIDE, { adminId, id, data: dto });
  }

  @Get('reports')
  reports(): Promise<Report[]> {
    return this.moderation.send(ModerationPatterns.LIST_REPORTS, {});
  }
}
