/**
 * A small, pure PROVIDER. Keeping the rule in its own class means it can be
 * unit-tested alone and replaced (e.g. different weights per role) by changing
 * the provider registration only. The mockup shows a "profile completeness
 * meter"; this is where its number comes from.
 */
import { Injectable } from '@nestjs/common';
import { MediaKind, type UserProfile } from '@app/contracts';

@Injectable()
export class ProfileCompletenessCalculator {
  calculate(profile: Omit<UserProfile, 'completeness'>): number {
    const hasPhoto = profile.mediaLinks.some((m) => m.kind === MediaKind.PHOTO);
    const hasReel = profile.mediaLinks.some(
      (m) => m.kind === MediaKind.SHOWREEL || m.kind === MediaKind.VIDEO,
    );
    const parts: Array<[boolean, number]> = [
      [profile.displayName.trim().length >= 2, 10],
      [(profile.bio ?? '').trim().length >= 50, 20],
      [Boolean(profile.location), 10],
      [profile.skills.length >= 3, 15],
      [Boolean(profile.ageRange), 5],
      [hasPhoto, 15],
      [hasReel, 15],
      [profile.verified, 10],
    ];
    return parts.reduce((sum, [done, weight]) => sum + (done ? weight : 0), 0);
  }
}
