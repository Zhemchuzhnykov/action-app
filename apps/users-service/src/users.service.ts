import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventBus, nowIso } from '@app/common';
import {
  Events,
  MediaKind,
  MediaStatus,
  VerificationStatus,
  type DomainEventPayloads,
  type MediaAsset,
  type UpdateProfileDto,
  type UserProfile,
} from '@app/contracts';
import { ProfileCompletenessCalculator } from './profile-completeness.calculator';
import { ProfilesRepository, type StoredProfile } from './profiles.repository';

const toProfile = ({ id: _id, ...profile }: StoredProfile): UserProfile => profile;

@Injectable()
export class UsersService {
  constructor(
    private readonly profiles: ProfilesRepository,
    private readonly completeness: ProfileCompletenessCalculator,
    private readonly events: EventBus,
  ) {}

  /** Reaction to auth.user.registered: every account gets an empty profile. */
  async createFromRegistration(
    user: DomainEventPayloads[typeof Events.USER_REGISTERED],
  ): Promise<void> {
    if (await this.profiles.findById(user.userId)) {
      return; // idempotent: the same event may be delivered twice
    }
    await this.saveAndPublish({
      id: user.userId,
      userId: user.userId,
      displayName: user.displayName,
      role: user.role,
      skills: [],
      mediaLinks: [],
      verified: false,
      completeness: 0,
      updatedAt: nowIso(),
    });
  }

  async getProfile(userId: string): Promise<UserProfile> {
    return toProfile(await this.findOrFail(userId));
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserProfile> {
    const profile = await this.findOrFail(userId);
    const ageMin = dto.ageMin ?? profile.ageRange?.min;
    const ageMax = dto.ageMax ?? profile.ageRange?.max;
    if (ageMin !== undefined && ageMax !== undefined && ageMin > ageMax) {
      throw new BadRequestException('ageMin must not be greater than ageMax');
    }
    const updated: StoredProfile = {
      ...profile,
      displayName: dto.displayName ?? profile.displayName,
      bio: dto.bio ?? profile.bio,
      location: dto.location ?? profile.location,
      skills: dto.skills ?? profile.skills,
      mediaLinks: dto.mediaLinks ?? profile.mediaLinks,
      ageRange:
        ageMin !== undefined && ageMax !== undefined
          ? { min: ageMin, max: ageMax }
          : profile.ageRange,
    };
    return toProfile(await this.saveAndPublish(updated));
  }

  /** Reaction to verification.status.changed: shows the verified badge. */
  async setVerification(userId: string, status: VerificationStatus): Promise<void> {
    const profile = await this.profiles.findById(userId);
    if (!profile) return;
    profile.verified = status === VerificationStatus.VERIFIED;
    await this.saveAndPublish(profile);
  }

  /** Reaction to media.asset.processed: processed photos/reels join the profile. */
  async attachMedia(asset: MediaAsset): Promise<void> {
    const profile = await this.profiles.findById(asset.ownerId);
    if (!profile || asset.status !== MediaStatus.READY || !asset.url) return;
    if (asset.kind === MediaKind.DOCUMENT) return; // documents are private
    if (profile.mediaLinks.some((m) => m.url === asset.url)) return;
    profile.mediaLinks.push({ kind: asset.kind, url: asset.url, title: asset.fileName });
    await this.saveAndPublish(profile);
  }

  private async findOrFail(userId: string): Promise<StoredProfile> {
    const profile = await this.profiles.findById(userId);
    if (!profile) {
      throw new NotFoundException(`Profile of user ${userId} not found`);
    }
    return profile;
  }

  private async saveAndPublish(profile: StoredProfile): Promise<StoredProfile> {
    profile.completeness = this.completeness.calculate(profile);
    profile.updatedAt = nowIso();
    await this.profiles.save(profile);
    // search-service re-indexes it; recommendation-service updates its matching data.
    await this.events.publish(Events.PROFILE_UPDATED, { profile: toProfile(profile) });
    return profile;
  }
}
