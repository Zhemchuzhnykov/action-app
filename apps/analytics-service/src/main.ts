import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { AnalyticsModule } from './analytics.module';

void bootstrapMicroservice(AnalyticsModule, ServiceName.ANALYTICS);
