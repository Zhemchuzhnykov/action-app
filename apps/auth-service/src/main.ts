import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { AuthModule } from './auth.module';

// See libs/common/src/bootstrap/bootstrap-microservice.ts for what happens here.
void bootstrapMicroservice(AuthModule, ServiceName.AUTH);
