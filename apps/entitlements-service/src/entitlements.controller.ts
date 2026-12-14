import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { EntitlementsPatterns, Events, type DomainEvent, type Entitlements } from '@app/contracts';
import { EntitlementsService } from './entitlements.service';

@Controller()
export class EntitlementsController {
  constructor(private readonly entitlements: EntitlementsService) {}

  @MessagePattern(EntitlementsPatterns.GET)
  get(@Payload('userId') userId: string): Promise<Entitlements> {
    return this.entitlements.get(userId);
  }

  /** Other services can ask "may this user do X?" before doing it. */
  @MessagePattern(EntitlementsPatterns.CHECK_FEATURE)
  check(@Payload() p: { userId: string; feature: string }) {
    return this.entitlements.check(p.userId, p.feature);
  }

  @EventPattern(Events.SUBSCRIPTION_ACTIVATED)
  onSubscriptionActivated(@Payload() e: DomainEvent<typeof Events.SUBSCRIPTION_ACTIVATED>) {
    return this.entitlements.activateSubscription(e.payload);
  }

  @EventPattern(Events.BOOST_PURCHASED)
  onBoostPurchased(@Payload() e: DomainEvent<typeof Events.BOOST_PURCHASED>) {
    return this.entitlements.activateBoost(e.payload);
  }
}
