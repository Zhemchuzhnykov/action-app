import { Injectable } from '@nestjs/common';
import { nowIso } from '@app/common';
import {
  Events,
  type AnalyticsSummary,
  type DomainEvent,
  type TrackEventDto,
} from '@app/contracts';
import { AnalyticsStore } from './analytics.store';

/** Domain event -> counter name used in the summary. */
const COUNTERS: Partial<Record<string, string>> = {
  [Events.USER_REGISTERED]: 'users_registered',
  [Events.PROJECT_CREATED]: 'projects_created',
  [Events.CASTING_PUBLISHED]: 'castings_published',
  [Events.APPLICATION_SUBMITTED]: 'applications_submitted',
  [Events.REVIEW_CREATED]: 'reviews_created',
  [Events.SUBSCRIPTION_ACTIVATED]: 'premium_subscriptions',
  [Events.BOOST_PURCHASED]: 'paid_boosts',
};

@Injectable()
export class AnalyticsService {
  constructor(private readonly store: AnalyticsStore) {}

  track(userId: string | undefined, dto: TrackEventDto): { tracked: true } {
    const at = nowIso();
    this.store.record({ name: dto.name, userId, properties: dto.properties, at });
    if (userId) this.store.touchUser(userId, at);
    return { tracked: true };
  }

  recordDomainEvent(event: DomainEvent): void {
    this.store.record({ name: event.name, at: event.occurredAt });
    const counter = COUNTERS[event.name];
    if (counter) this.store.increment(counter);
    const userId = (event.payload as { userId?: string }).userId;
    if (userId) this.store.touchUser(userId, event.occurredAt);
  }

  summary(): AnalyticsSummary {
    const totals = this.store.counters();
    const active = this.store.activeUsersSince(Date.now() - 30 * 86_400_000);
    const target = (metric: string, goal: number, current: number) => ({
      metric,
      target: goal,
      current,
      progressPercent: Math.round((current / goal) * 1000) / 10,
    });
    return {
      totals,
      activeUsersLast30Days: active,
      targets2026: [
        target('Active users', 2000, active),
        target('Premium subscriptions', 30, totals.premium_subscriptions ?? 0),
        target('Paid boosts', 40, totals.paid_boosts ?? 0),
        target('Active projects', 80, totals.projects_created ?? 0),
      ],
    };
  }
}
