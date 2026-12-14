import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ApplicationsModule } from './applications.module';

void bootstrapMicroservice(ApplicationsModule, ServiceName.APPLICATIONS);
