import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { Project } from '@app/contracts';

export abstract class ProjectsRepository extends Repository<Project> {}

@Injectable()
export class InMemoryProjectsRepository
  extends InMemoryRepository<Project>
  implements ProjectsRepository {}
