import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { CheckoutSession } from '@app/contracts';

export abstract class CheckoutSessionsRepository extends Repository<CheckoutSession> {}
@Injectable()
export class InMemoryCheckoutSessionsRepository
  extends InMemoryRepository<CheckoutSession>
  implements CheckoutSessionsRepository {}

/** Webhook event ids already handled (providers may deliver an event twice). */
export interface ProcessedWebhook {
  id: string;
  processedAt: string;
}
export abstract class ProcessedWebhooksRepository extends Repository<ProcessedWebhook> {}
@Injectable()
export class InMemoryProcessedWebhooksRepository
  extends InMemoryRepository<ProcessedWebhook>
  implements ProcessedWebhooksRepository {}
