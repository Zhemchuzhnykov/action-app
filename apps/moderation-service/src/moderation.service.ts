import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventBus, newId, nowIso } from '@app/common';
import {
  ContentType,
  Events,
  ModerationDecision,
  ModerationItemStatus,
  type Casting,
  type CreateReportDto,
  type ModerationDecisionDto,
  type ModerationItem,
  type Report,
} from '@app/contracts';
import {
  BlocksRepository,
  ModerationItemsRepository,
  ReportsRepository,
} from './moderation.repository';
import { ScamDetector } from './scam-detector';

/** This many reports about the same target put it into the review queue. */
const REPORTS_BEFORE_REVIEW = 3;

@Injectable()
export class ModerationService {
  private readonly logger = new Logger(ModerationService.name);
  private readonly autoApproveBelow: number;

  constructor(
    private readonly items: ModerationItemsRepository,
    private readonly reports: ReportsRepository,
    private readonly blocks: BlocksRepository,
    private readonly detector: ScamDetector,
    private readonly events: EventBus,
    config: ConfigService,
  ) {
    // A constructor parameter without `private readonly` is used only here.
    this.autoApproveBelow = Number(config.get('MODERATION_AUTO_APPROVE_BELOW', '0.4'));
  }

  /** Every submitted casting is scored; risky ones go to the manual queue. */
  async reviewCasting(casting: Casting): Promise<void> {
    const text = [casting.title, casting.description, ...casting.requirements].join('\n');
    const { score, flags } = this.detector.analyze(text, casting.payAmount);

    if (score < this.autoApproveBelow) {
      await this.events.publish(Events.MODERATION_DECISION_MADE, {
        contentType: ContentType.CASTING,
        contentId: casting.id,
        decision: ModerationDecision.APPROVED,
        automatic: true,
      });
      return;
    }
    await this.items.save({
      id: newId(),
      contentType: ContentType.CASTING,
      contentId: casting.id,
      preview: casting.title,
      reason: 'Automatic scam/spam detector',
      autoScore: score,
      flags,
      status: ModerationItemStatus.PENDING,
      createdAt: nowIso(),
    });
    this.logger.warn(
      `Casting "${casting.title}" held for review (score ${score}: ${flags.join(', ')})`,
    );
  }

  queue(status: ModerationItemStatus = ModerationItemStatus.PENDING): Promise<ModerationItem[]> {
    return this.items.findMany((i) => i.status === status);
  }

  async decide(
    adminId: string,
    itemId: string,
    dto: ModerationDecisionDto,
  ): Promise<ModerationItem> {
    const item = await this.items.findById(itemId);
    if (!item) throw new NotFoundException(`Moderation item ${itemId} not found`);
    if (item.status !== ModerationItemStatus.PENDING) {
      throw new ConflictException('This item was already decided');
    }
    item.status =
      dto.decision === ModerationDecision.APPROVED
        ? ModerationItemStatus.APPROVED
        : ModerationItemStatus.REJECTED;
    item.decidedBy = adminId;
    await this.items.save(item);
    await this.events.publish(Events.MODERATION_DECISION_MADE, {
      contentType: item.contentType,
      contentId: item.contentId,
      decision: dto.decision,
      automatic: false,
      reason: dto.note,
    });
    return item;
  }

  async report(reporterId: string, dto: CreateReportDto): Promise<Report> {
    const report: Report = { id: newId(), reporterId, ...dto, createdAt: nowIso() };
    await this.reports.save(report);

    const count = await this.reports.count(
      (r) => r.targetType === dto.targetType && r.targetId === dto.targetId,
    );
    const alreadyQueued = await this.items.count(
      (i) => i.contentId === dto.targetId && i.status === ModerationItemStatus.PENDING,
    );
    if (count >= REPORTS_BEFORE_REVIEW && !alreadyQueued) {
      await this.items.save({
        id: newId(),
        contentType: dto.targetType,
        contentId: dto.targetId,
        preview: `${dto.targetType} ${dto.targetId}`,
        reason: `Reported by ${count} users`,
        autoScore: 0,
        flags: ['user-reports'],
        status: ModerationItemStatus.PENDING,
        createdAt: nowIso(),
      });
    }
    return report;
  }

  listReports(): Promise<Report[]> {
    return this.reports.findMany();
  }

  async blockUser(adminId: string, userId: string, reason: string): Promise<{ blocked: true }> {
    await this.blocks.save({ id: userId, reason, blockedBy: adminId, createdAt: nowIso() });
    // auth-service stops logins, messaging-service stops chat.
    await this.events.publish(Events.USER_BLOCKED, { userId, reason, blockedBy: adminId });
    return { blocked: true };
  }
}
