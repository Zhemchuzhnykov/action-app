import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EventBus, newId, nowIso } from '@app/common';
import {
  Events,
  PaymentKind,
  PaymentStatus,
  PlanTier,
  type CheckoutSession,
  type CreateCheckoutDto,
} from '@app/contracts';
import { CheckoutSessionsRepository, ProcessedWebhooksRepository } from './payments.repository';
import { BOOST_PRICES, CURRENCY, PLAN_PRICES, SUBSCRIPTION_PERIOD_DAYS } from './price-catalog';
import { PaymentProvider } from './providers/payment-provider';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly sessions: CheckoutSessionsRepository,
    private readonly processedWebhooks: ProcessedWebhooksRepository,
    private readonly provider: PaymentProvider,
    private readonly events: EventBus,
  ) {}

  async createCheckout(userId: string, dto: CreateCheckoutDto): Promise<CheckoutSession> {
    const id = newId();
    let amountCents: number;
    let description: string;
    if (dto.kind === PaymentKind.SUBSCRIPTION) {
      if (dto.plan !== PlanTier.PRO && dto.plan !== PlanTier.STUDIO) {
        throw new BadRequestException('Choose the "pro" or "studio" plan');
      }
      ({ amountCents, label: description } = PLAN_PRICES[dto.plan]);
    } else {
      if (!dto.boostTargetType || !dto.boostTargetId) {
        throw new BadRequestException('A boost needs boostTargetType and boostTargetId');
      }
      amountCents = BOOST_PRICES[dto.boostTargetType].amountCents;
      description = `Boost for ${dto.boostTargetType} ${dto.boostTargetId}`;
    }
    const { checkoutUrl } = await this.provider.createCheckout({
      sessionId: id,
      amountCents,
      currency: CURRENCY,
      description,
      mode: dto.kind === PaymentKind.SUBSCRIPTION ? 'subscription' : 'payment',
    });
    const session: CheckoutSession = {
      id,
      userId,
      kind: dto.kind,
      plan: dto.plan,
      boostTargetType: dto.boostTargetType,
      boostTargetId: dto.boostTargetId,
      amountCents,
      currency: CURRENCY,
      status: PaymentStatus.PENDING,
      checkoutUrl,
      createdAt: nowIso(),
    };
    return this.sessions.save(session);
  }

  async handleWebhook(
    rawBody: string,
    signature: string | undefined,
  ): Promise<{ received: true; duplicate?: true }> {
    const event = this.provider.parseWebhook(rawBody, signature);

    // IDEMPOTENCY: providers retry webhooks, so the same event can arrive
    // twice. Processing it twice could grant two subscriptions.
    if (await this.processedWebhooks.findById(event.id)) {
      return { received: true, duplicate: true };
    }

    const session = await this.sessions.findById(event.data.sessionId);
    if (!session) {
      throw new NotFoundException(`Checkout session ${event.data.sessionId} not found`);
    }
    if (event.type === 'checkout.session.completed' && session.status === PaymentStatus.PENDING) {
      session.status = PaymentStatus.PAID;
      await this.sessions.save(session);
      await this.publishPurchase(session);
    } else if (event.type === 'checkout.session.expired') {
      session.status = PaymentStatus.FAILED;
      await this.sessions.save(session);
    } else {
      this.logger.log(`Ignoring webhook type "${event.type}"`);
    }
    await this.processedWebhooks.save({ id: event.id, processedAt: nowIso() });
    return { received: true };
  }

  listMine(userId: string): Promise<CheckoutSession[]> {
    return this.sessions.findMany((s) => s.userId === userId);
  }

  private async publishPurchase(session: CheckoutSession): Promise<void> {
    if (session.kind === PaymentKind.SUBSCRIPTION && session.plan) {
      const periodEnd = new Date(Date.now() + SUBSCRIPTION_PERIOD_DAYS * 86_400_000).toISOString();
      await this.events.publish(Events.SUBSCRIPTION_ACTIVATED, {
        userId: session.userId,
        plan: session.plan,
        periodEnd,
      });
    } else if (session.boostTargetType && session.boostTargetId) {
      await this.events.publish(Events.BOOST_PURCHASED, {
        userId: session.userId,
        targetType: session.boostTargetType,
        targetId: session.boostTargetId,
        durationDays: BOOST_PRICES[session.boostTargetType].durationDays,
      });
    }
  }
}
