import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { PaymentsModule } from './payments.module';

void bootstrapMicroservice(PaymentsModule, ServiceName.PAYMENTS);
