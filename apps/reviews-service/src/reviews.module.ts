/** reviews-service: ratings and reviews between collaborators. */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ReviewsController } from './reviews.controller';
import { InMemoryReviewsRepository, ReviewsRepository } from './reviews.repository';
import { ReviewsService } from './reviews.service';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.REVIEWS }),
    HealthModule.register(ServiceName.REVIEWS),
  ],
  controllers: [ReviewsController],
  providers: [ReviewsService, { provide: ReviewsRepository, useClass: InMemoryReviewsRepository }],
})
export class ReviewsModule {}
