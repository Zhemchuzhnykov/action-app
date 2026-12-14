import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { UsersModule } from './users.module';

void bootstrapMicroservice(UsersModule, ServiceName.USERS);
