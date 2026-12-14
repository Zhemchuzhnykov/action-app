import { Injectable } from '@nestjs/common';
import { PayType, type Casting, type UserProfile } from '@app/contracts';

export interface RankedCasting {
  score: number;
  reasons: string[];
}

export abstract class RankingStrategy {
  abstract rank(
    casting: Casting,
    profile: UserProfile | undefined,
    boosted: boolean,
  ): RankedCasting;
}

/** Transparent rules: each one adds to the score and explains itself. */
@Injectable()
export class RulesRankingStrategy extends RankingStrategy {
  rank(casting: Casting, profile: UserProfile | undefined, boosted: boolean): RankedCasting {
    let score = 0;
    const reasons: string[] = [];
    if (profile && casting.roleType === profile.role) {
      score += 0.5;
      reasons.push(`Matches your role (${profile.role})`);
    }
    if (profile?.location && casting.location?.toLowerCase() === profile.location.toLowerCase()) {
      score += 0.2;
      reasons.push(`In your city (${casting.location})`);
    }
    if (casting.payType === PayType.PAID) {
      score += 0.1;
      reasons.push('Paid');
    }
    const ageDays =
      (Date.now() - Date.parse(casting.publishedAt ?? casting.createdAt)) / 86_400_000;
    score += 0.1 * Math.max(0, 1 - ageDays / 30);
    if (boosted) {
      score += 0.3;
      reasons.push('Promoted');
    }
    return { score: Math.round(score * 100) / 100, reasons };
  }
}
