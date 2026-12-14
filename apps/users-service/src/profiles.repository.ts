import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { UserProfile } from '@app/contracts';

/** Stored shape: the profile plus an `id` (= userId) for the repository. */
export type StoredProfile = UserProfile & { id: string };

export abstract class ProfilesRepository extends Repository<StoredProfile> {}

@Injectable()
export class InMemoryProfilesRepository
  extends InMemoryRepository<StoredProfile>
  implements ProfilesRepository {}
