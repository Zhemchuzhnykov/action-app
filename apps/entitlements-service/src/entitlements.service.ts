import { Injectable, Logger } from '@nestjs/common';
import { EventBus, newId, nowIso } from '@app/common';
import { Events, PlanTier, type DomainEventPayloads, type Entitlements } from '@app/contracts';
import { BoostsRepository, SubscriptionsRepository } from './entitlements.repository';
import { PLAN_FEATURES } from './plan-features';

@Injectable()
export class EntitlementsService {
  private readonly logger = new Logger(EntitlementsService.name);

  constructor(
    private readonly subscriptions: SubscriptionsRepository,
    private readonly boosts: BoostsRepository,
    private readonly events: EventBus,
  ) {}

  async get(userId: string): Promise<Entitlements> {
    const subscription = await this.subscriptions.findById(userId);
    const active = subscription && Date.parse(subscription.expiresAt) > Date.now();
    const plan = active ? subscription.plan : PlanTier.FREE;
    return {
      userId,
      plan,
      planExpiresAt: active ? subscription.expiresAt : undefined,
      features: PLAN_FEATURES[plan],
      activeBoosts: await this.boosts.findMany((b) => b.userId === userId),
    };
  }

  async check(userId: string, feature: string): Promise<{ allowed: boolean; plan: PlanTier }> {
    const { plan, features } = await this.get(userId);
    return { allowed: features.includes(feature), plan };
  }

  async activateSubscription(
    p: DomainEventPayloads[typeof Events.SUBSCRIPTION_ACTIVATED],
  ): Promise<void> {
    await this.subscriptions.save({ id: p.userId, plan: p.plan, expiresAt: p.periodEnd });
    this.logger.log(`User ${p.userId} is now on the ${p.plan} plan until ${p.periodEnd}`);
  }

  async activateBoost(p: DomainEventPayloads[typeof Events.BOOST_PURCHASED]): Promise<void> {
    const boost = {
      id: newId(),
      userId: p.userId,
      targetType: p.targetType,
      targetId: p.targetId,
      startsAt: nowIso(),
      expiresAt: new Date(Date.now() + p.durationDays * 86_400_000).toISOString(),
    };
    await this.boosts.save(boost);
    // search-service and recommendation-service rank boosted items higher.
    await this.events.publish(Events.BOOST_ACTIVATED, {
      boostId: boost.id,
      targetType: boost.targetType,
      targetId: boost.targetId,
      expiresAt: boost.expiresAt,
    });
  }

  /** Called by the scheduler: removes boosts whose time is up. */
  async expireDueBoosts(): Promise<number> {
    const due = await this.boosts.findMany((b) => Date.parse(b.expiresAt) <= Date.now());
    for (const boost of due) {
      await this.boosts.delete(boost.id);
      await this.events.publish(Events.BOOST_EXPIRED, {
        boostId: boost.id,
        targetType: boost.targetType,
        targetId: boost.targetId,
      });
    }
    return due.length;
  }
}
