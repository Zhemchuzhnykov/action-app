import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { AggregationModule } from './aggregation.module';

void bootstrapMicroservice(AggregationModule, ServiceName.AGGREGATION);
