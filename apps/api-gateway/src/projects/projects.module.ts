import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ProjectsController } from './projects.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.PROJECTS])],
  controllers: [ProjectsController],
})
export class ProjectsModule {}
