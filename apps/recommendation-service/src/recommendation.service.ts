import { Injectable } from '@nestjs/common';
import { EventBus } from '@app/common';
import { Events, type Casting, type FeedItem, type UserProfile } from '@app/contracts';
import { RankingStrategy } from './ranking.strategy';
import { ReadModel } from './read-model';

@Injectable()
export class RecommendationService {
  constructor(
    private readonly readModel: ReadModel,
    private readonly ranking: RankingStrategy,
    private readonly events: EventBus,
  ) {}

  rememberProfile(profile: UserProfile): void {
    this.readModel.upsertProfile(profile);
  }

  /** New casting: remember it and tell notification-service who should hear about it. */
  async matchNewCasting(casting: Casting): Promise<void> {
    this.readModel.upsertCasting(casting);
    const userIds = this.readModel
      .allProfiles()
      .filter((p) => p.role === casting.roleType && p.userId !== casting.ownerId)
      .map((p) => p.userId);
    if (userIds.length > 0) {
      await this.events.publish(Events.MATCHES_FOUND, {
        castingId: casting.id,
        castingTitle: casting.title,
        userIds,
      });
    }
  }

  forgetCasting(castingId: string): void {
    this.readModel.removeCasting(castingId);
  }

  setBoosted(targetId: string, boosted: boolean): void {
    this.readModel.setBoosted(targetId, boosted);
  }

  feed(userId: string, limit = 20): FeedItem[] {
    const profile = this.readModel.getProfile(userId);
    return this.readModel
      .openCastings()
      .filter((c) => c.ownerId !== userId)
      .map((c) => {
        const boosted = this.readModel.isBoosted(c.id);
        const { score, reasons } = this.ranking.rank(c, profile, boosted);
        return { castingId: c.id, title: c.title, score, boosted, reasons };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}
