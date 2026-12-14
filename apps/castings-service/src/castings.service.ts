/**
 * =============================================================================
 *  CastingsService - business rules for castings (casting calls)
 * =============================================================================
 * A "service" in NestJS is just a PROVIDER that holds business logic. It knows
 * nothing about TCP, HTTP or message patterns; the controller translates
 * transport messages into method calls. That separation makes the logic easy
 * to unit-test and to reuse.
 *
 * CONSTRUCTOR INJECTION: NestJS reads the constructor's parameter types and
 * passes in the matching providers. `private readonly castings:
 * CastingsRepository` both declares the parameter and stores it as a field
 * (TypeScript "parameter properties"). You never call `new CastingsService()`.
 *
 * Errors: throw NestJS's built-in HTTP exceptions (NotFoundException,
 * ForbiddenException...). The global AllRpcExceptionsFilter sends them to the
 * caller with their status code, and the API gateway turns them back into the
 * matching HTTP response.
 */
import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EventBus, newId, nowIso, paginate } from '@app/common';
import {
  CastingSource,
  CastingStatus,
  ContentType,
  Events,
  ModerationDecision,
  UserRole,
  type AuthUser,
  type Casting,
  type CreateCastingDto,
  type DomainEventPayloads,
  type ListCastingsQueryDto,
  type Paginated,
  type ParsedCastingCard,
  type RawPost,
} from '@app/contracts';
import { CastingsRepository } from './castings.repository';

@Injectable()
export class CastingsService {
  // Nest's built-in Logger. Passing the class name as "context" prefixes every
  // line with [CastingsService], which helps when 21 apps log at once.
  private readonly logger = new Logger(CastingsService.name);

  constructor(
    private readonly castings: CastingsRepository,
    private readonly events: EventBus,
  ) {}

  /** A director/producer creates a casting. It waits for moderation first. */
  async create(ownerId: string, dto: CreateCastingDto): Promise<Casting> {
    const casting: Casting = {
      id: newId(),
      ownerId,
      projectId: dto.projectId,
      title: dto.title,
      description: dto.description,
      roleType: dto.roleType,
      requirements: dto.requirements ?? [],
      location: dto.location,
      payType: dto.payType,
      payAmount: dto.payAmount,
      deadline: dto.deadline,
      status: CastingStatus.PENDING_REVIEW,
      source: CastingSource.NATIVE,
      createdAt: nowIso(),
    };
    await this.castings.save(casting);
    // Fire-and-forget: moderation-service picks it up asynchronously.
    await this.events.publish(Events.CASTING_SUBMITTED, { casting });
    return casting;
  }

  /** The aggregation pipeline found a casting in an external channel. */
  async createFromAggregatedCard(card: ParsedCastingCard, post: RawPost): Promise<Casting> {
    const casting: Casting = {
      id: newId(),
      title: card.title,
      description: card.description,
      roleType: card.roleType,
      requirements: card.requirements,
      location: card.location,
      payType: card.payType,
      payAmount: card.payAmount,
      deadline: card.deadline,
      status: CastingStatus.PENDING_REVIEW,
      source: CastingSource.AGGREGATED,
      sourceUrl: card.sourceUrl ?? post.url,
      createdAt: nowIso(),
    };
    await this.castings.save(casting);
    this.logger.log(`Aggregated casting "${casting.title}" created from ${post.sourceKind}`);
    await this.events.publish(Events.CASTING_SUBMITTED, { casting });
    return casting;
  }

  /** Public listing: only published castings, newest first, with filters. */
  async list(query: ListCastingsQueryDto): Promise<Paginated<Casting>> {
    const published = await this.castings.findPublished();
    const location = query.location?.toLowerCase();
    const filtered = published
      .filter((c) => !query.roleType || c.roleType === query.roleType)
      .filter((c) => !query.payType || c.payType === query.payType)
      .filter((c) => !location || c.location?.toLowerCase() === location)
      .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
    return paginate(filtered, query.limit, query.offset);
  }

  /** Non-published castings are visible only to their owner and to admins. */
  async get(id: string, viewer?: AuthUser): Promise<Casting> {
    const casting = await this.castings.findById(id);
    const canSee =
      casting &&
      (casting.status === CastingStatus.PUBLISHED ||
        casting.ownerId === viewer?.id ||
        viewer?.role === UserRole.ADMIN);
    if (!casting || !canSee) {
      throw new NotFoundException(`Casting ${id} not found`);
    }
    return casting;
  }

  async close(id: string, requesterId: string): Promise<Casting> {
    const casting = await this.castings.findById(id);
    if (!casting) {
      throw new NotFoundException(`Casting ${id} not found`);
    }
    if (casting.ownerId !== requesterId) {
      throw new ForbiddenException('Only the owner can close this casting');
    }
    casting.status = CastingStatus.CLOSED;
    await this.castings.save(casting);
    await this.events.publish(Events.CASTING_CLOSED, { castingId: casting.id });
    return casting;
  }

  /** Reacts to moderation-service's decision about a casting. */
  async applyModerationDecision(
    decision: DomainEventPayloads[typeof Events.MODERATION_DECISION_MADE],
  ): Promise<void> {
    if (decision.contentType !== ContentType.CASTING) {
      return; // decisions about other content types are not ours
    }
    const casting = await this.castings.findById(decision.contentId);
    if (!casting || casting.status !== CastingStatus.PENDING_REVIEW) {
      return; // idempotency: ignore duplicates and stale decisions
    }
    if (decision.decision === ModerationDecision.APPROVED) {
      casting.status = CastingStatus.PUBLISHED;
      casting.publishedAt = nowIso();
      await this.castings.save(casting);
      await this.events.publish(Events.CASTING_PUBLISHED, { casting });
    } else {
      casting.status = CastingStatus.REJECTED;
      await this.castings.save(casting);
      this.logger.log(`Casting ${casting.id} rejected by moderation: ${decision.reason ?? 'n/a'}`);
    }
  }
}
