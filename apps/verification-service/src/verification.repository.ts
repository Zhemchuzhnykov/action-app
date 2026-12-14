import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { VerificationRequest } from '@app/contracts';

export abstract class VerificationRepository extends Repository<VerificationRequest> {}

@Injectable()
export class InMemoryVerificationRepository
  extends InMemoryRepository<VerificationRequest>
  implements VerificationRepository {}
