import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ProjectsModule } from './projects.module';

void bootstrapMicroservice(ProjectsModule, ServiceName.PROJECTS);
