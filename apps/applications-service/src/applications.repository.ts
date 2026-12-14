import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { JobApplication } from '@app/contracts';

export abstract class ApplicationsRepository extends Repository<JobApplication> {}

@Injectable()
export class InMemoryApplicationsRepository
  extends InMemoryRepository<JobApplication>
  implements ApplicationsRepository {}
