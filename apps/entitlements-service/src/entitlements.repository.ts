import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { Boost, PlanTier } from '@app/contracts';

export interface Subscription {
  id: string; // = userId
  plan: PlanTier;
  expiresAt: string;
}

export abstract class SubscriptionsRepository extends Repository<Subscription> {}
@Injectable()
export class InMemorySubscriptionsRepository
  extends InMemoryRepository<Subscription>
  implements SubscriptionsRepository {}

export abstract class BoostsRepository extends Repository<Boost> {}
@Injectable()
export class InMemoryBoostsRepository
  extends InMemoryRepository<Boost>
  implements BoostsRepository {}
