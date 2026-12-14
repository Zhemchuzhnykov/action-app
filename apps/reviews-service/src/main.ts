import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ReviewsModule } from './reviews.module';

void bootstrapMicroservice(ReviewsModule, ServiceName.REVIEWS);
