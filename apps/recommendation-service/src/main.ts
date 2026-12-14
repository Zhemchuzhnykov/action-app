import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { RecommendationModule } from './recommendation.module';

void bootstrapMicroservice(RecommendationModule, ServiceName.RECOMMENDATION);
