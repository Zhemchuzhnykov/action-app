/** projects-service: project cards, team members, open positions. */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ProjectsController } from './projects.controller';
import { InMemoryProjectsRepository, ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.PROJECTS }),
    HealthModule.register(ServiceName.PROJECTS),
  ],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    { provide: ProjectsRepository, useClass: InMemoryProjectsRepository },
  ],
})
export class ProjectsModule {}
