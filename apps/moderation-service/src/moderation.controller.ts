import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  Events,
  ModerationPatterns,
  type CreateReportDto,
  type DomainEvent,
  type ModerationDecisionDto,
  type ModerationItem,
  type ModerationItemStatus,
  type Report,
} from '@app/contracts';
import { ModerationService } from './moderation.service';

@Controller()
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @MessagePattern(ModerationPatterns.QUEUE)
  queue(@Payload() p: { status?: ModerationItemStatus }): Promise<ModerationItem[]> {
    return this.moderation.queue(p.status);
  }

  @MessagePattern(ModerationPatterns.DECIDE)
  decide(
    @Payload() p: { adminId: string; id: string; data: ModerationDecisionDto },
  ): Promise<ModerationItem> {
    return this.moderation.decide(p.adminId, p.id, p.data);
  }

  @MessagePattern(ModerationPatterns.REPORT)
  report(@Payload() p: { reporterId: string; data: CreateReportDto }): Promise<Report> {
    return this.moderation.report(p.reporterId, p.data);
  }

  @MessagePattern(ModerationPatterns.LIST_REPORTS)
  listReports(): Promise<Report[]> {
    return this.moderation.listReports();
  }

  @MessagePattern(ModerationPatterns.BLOCK_USER)
  blockUser(@Payload() p: { adminId: string; userId: string; reason: string }) {
    return this.moderation.blockUser(p.adminId, p.userId, p.reason);
  }

  @EventPattern(Events.CASTING_SUBMITTED)
  async onCastingSubmitted(@Payload() event: DomainEvent<typeof Events.CASTING_SUBMITTED>) {
    await this.moderation.reviewCasting(event.payload.casting);
  }
}
