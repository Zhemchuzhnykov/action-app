import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  ReviewsPatterns,
  type CreateReviewDto,
  type RatingSummary,
  type Review,
} from '@app/contracts';
import { ReviewsService } from './reviews.service';

@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @MessagePattern(ReviewsPatterns.CREATE)
  create(@Payload() p: { authorId: string; data: CreateReviewDto }): Promise<Review> {
    return this.reviews.create(p.authorId, p.data);
  }

  @MessagePattern(ReviewsPatterns.LIST_FOR_USER)
  listForUser(@Payload('subjectId') subjectId: string): Promise<Review[]> {
    return this.reviews.listForUser(subjectId);
  }

  @MessagePattern(ReviewsPatterns.SUMMARY)
  summary(@Payload('subjectId') subjectId: string): Promise<RatingSummary> {
    return this.reviews.summary(subjectId);
  }
}
