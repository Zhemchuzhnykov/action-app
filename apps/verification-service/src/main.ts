import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { VerificationModule } from './verification.module';

void bootstrapMicroservice(VerificationModule, ServiceName.VERIFICATION);
