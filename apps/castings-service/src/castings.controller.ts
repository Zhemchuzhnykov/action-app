/**
 * =============================================================================
 *  CastingsController - the transport layer of castings-service
 * =============================================================================
 * In an HTTP app, controller methods are bound to URLs with @Get('/path').
 * In a MICROSERVICE they are bound to message patterns:
 *
 *  @MessagePattern(pattern)  REQUEST-RESPONSE. The method's return value (a
 *                            value, a Promise or an Observable) is sent back to
 *                            the caller of `client.send(pattern, data)`.
 *
 *  @EventPattern(pattern)    EVENT. Called for `client.emit(pattern, data)`.
 *                            Nothing is sent back; the publisher is not waiting.
 *
 *  @Payload()                PARAMETER DECORATOR: injects the message's data.
 *                            @Payload('id') would inject only `data.id`.
 *
 *  @Ctx()                    Injects the transport context (TcpContext,
 *                            RmqContext...) with low-level details such as the
 *                            pattern or broker message metadata.
 *
 * Controllers should stay THIN: unpack the payload, call the service, return.
 *
 * Note on `import { type X }`: parameters of decorated methods are recorded as
 * runtime metadata (that is how NestJS knows what to inject). Interfaces have
 * no runtime value, so with the `isolatedModules` compiler option they must be
 * imported with the `type` keyword.
 */
import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, MessagePattern, Payload, TcpContext } from '@nestjs/microservices';
import {
  CastingsPatterns,
  Events,
  type AuthUser,
  type Casting,
  type CreateCastingDto,
  type DomainEvent,
  type ListCastingsQueryDto,
  type Paginated,
} from '@app/contracts';
import { CastingsService } from './castings.service';

@Controller()
export class CastingsController {
  private readonly logger = new Logger(CastingsController.name);

  constructor(private readonly castingsService: CastingsService) {}

  // ----------------------------------------------- request-response handlers

  @MessagePattern(CastingsPatterns.CREATE)
  create(@Payload() payload: { ownerId: string; data: CreateCastingDto }): Promise<Casting> {
    return this.castingsService.create(payload.ownerId, payload.data);
  }

  @MessagePattern(CastingsPatterns.LIST)
  list(@Payload() query: ListCastingsQueryDto): Promise<Paginated<Casting>> {
    return this.castingsService.list(query);
  }

  @MessagePattern(CastingsPatterns.GET)
  get(
    @Payload() payload: { id: string; viewer?: AuthUser },
    // Shown here for learning: the TCP context exposes the matched pattern.
    @Ctx() context: TcpContext,
  ): Promise<Casting> {
    this.logger.debug(`Handling "${context.getPattern()}" for casting ${payload.id}`);
    return this.castingsService.get(payload.id, payload.viewer);
  }

  @MessagePattern(CastingsPatterns.CLOSE)
  close(@Payload() payload: { id: string; requesterId: string }): Promise<Casting> {
    return this.castingsService.close(payload.id, payload.requesterId);
  }

  // ------------------------------------------------------------ event handlers

  /** parser-service extracted a casting card from an external post. */
  @EventPattern(Events.CASTING_EXTRACTED)
  async onCastingExtracted(
    @Payload() event: DomainEvent<typeof Events.CASTING_EXTRACTED>,
  ): Promise<void> {
    await this.castingsService.createFromAggregatedCard(event.payload.card, event.payload.post);
  }

  /** moderation-service approved or rejected a piece of content. */
  @EventPattern(Events.MODERATION_DECISION_MADE)
  async onModerationDecision(
    @Payload() event: DomainEvent<typeof Events.MODERATION_DECISION_MADE>,
  ): Promise<void> {
    await this.castingsService.applyModerationDecision(event.payload);
  }
}
