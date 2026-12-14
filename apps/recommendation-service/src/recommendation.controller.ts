import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { Events, RecommendationPatterns, type DomainEvent, type FeedItem } from '@app/contracts';
import { RecommendationService } from './recommendation.service';

@Controller()
export class RecommendationController {
  constructor(private readonly recommendations: RecommendationService) {}

  @MessagePattern(RecommendationPatterns.FEED)
  feed(@Payload() p: { userId: string; limit?: number }): FeedItem[] {
    return this.recommendations.feed(p.userId, p.limit);
  }

  @EventPattern(Events.PROFILE_UPDATED)
  onProfileUpdated(@Payload() e: DomainEvent<typeof Events.PROFILE_UPDATED>) {
    this.recommendations.rememberProfile(e.payload.profile);
  }

  @EventPattern(Events.CASTING_PUBLISHED)
  onCastingPublished(@Payload() e: DomainEvent<typeof Events.CASTING_PUBLISHED>) {
    return this.recommendations.matchNewCasting(e.payload.casting);
  }

  @EventPattern(Events.CASTING_CLOSED)
  onCastingClosed(@Payload() e: DomainEvent<typeof Events.CASTING_CLOSED>) {
    this.recommendations.forgetCasting(e.payload.castingId);
  }

  @EventPattern([Events.BOOST_ACTIVATED, Events.BOOST_EXPIRED])
  onBoostChanged(
    @Payload() e: DomainEvent<typeof Events.BOOST_ACTIVATED | typeof Events.BOOST_EXPIRED>,
  ) {
    this.recommendations.setBoosted(e.payload.targetId, e.name === Events.BOOST_ACTIVATED);
  }
}
