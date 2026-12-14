/**
 * One handler subscribes to MANY events: @EventPattern accepts an array.
 * (With a broker, analytics would instead bind to a wildcard such as "#".)
 */
import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  AnalyticsPatterns,
  Events,
  type AnalyticsSummary,
  type DomainEvent,
  type TrackEventDto,
} from '@app/contracts';
import { AnalyticsService } from './analytics.service';

@Controller()
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @MessagePattern(AnalyticsPatterns.TRACK)
  track(@Payload() p: { userId?: string; data: TrackEventDto }) {
    return this.analytics.track(p.userId, p.data);
  }

  @MessagePattern(AnalyticsPatterns.SUMMARY)
  summary(): AnalyticsSummary {
    return this.analytics.summary();
  }

  @EventPattern([
    Events.USER_REGISTERED,
    Events.USER_LOGGED_IN,
    Events.PROJECT_CREATED,
    Events.CASTING_PUBLISHED,
    Events.APPLICATION_SUBMITTED,
    Events.REVIEW_CREATED,
    Events.SUBSCRIPTION_ACTIVATED,
    Events.BOOST_PURCHASED,
  ])
  onDomainEvent(@Payload() event: DomainEvent) {
    this.analytics.recordDomainEvent(event);
  }
}
