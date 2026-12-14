import { Injectable } from '@nestjs/common';
import type { Casting, UserProfile } from '@app/contracts';

/** The data recommendation-service needs, copied from other services' events. */
export abstract class ReadModel {
  abstract upsertProfile(profile: UserProfile): void;
  abstract getProfile(userId: string): UserProfile | undefined;
  abstract allProfiles(): UserProfile[];
  abstract upsertCasting(casting: Casting): void;
  abstract removeCasting(id: string): void;
  abstract openCastings(): Casting[];
  abstract setBoosted(targetId: string, boosted: boolean): void;
  abstract isBoosted(targetId: string): boolean;
}

@Injectable()
export class InMemoryReadModel extends ReadModel {
  private readonly profiles = new Map<string, UserProfile>();
  private readonly castings = new Map<string, Casting>();
  private readonly boosted = new Set<string>();

  upsertProfile(profile: UserProfile) {
    this.profiles.set(profile.userId, profile);
  }
  getProfile(userId: string) {
    return this.profiles.get(userId);
  }
  allProfiles() {
    return [...this.profiles.values()];
  }
  upsertCasting(casting: Casting) {
    this.castings.set(casting.id, casting);
  }
  removeCasting(id: string) {
    this.castings.delete(id);
  }
  openCastings() {
    return [...this.castings.values()];
  }
  setBoosted(targetId: string, boosted: boolean) {
    if (boosted) this.boosted.add(targetId);
    else this.boosted.delete(targetId);
  }
  isBoosted(targetId: string) {
    return this.boosted.has(targetId);
  }
}
