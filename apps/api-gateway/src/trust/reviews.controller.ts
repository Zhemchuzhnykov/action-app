import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, Public, ServiceClient } from '@app/common';
import {
  CreateReviewDto,
  ReviewsPatterns,
  ServiceName,
  type RatingSummary,
  type Review,
} from '@app/contracts';

@ApiTags('trust')
@ApiBearerAuth()
@Controller()
export class ReviewsController {
  constructor(@InjectServiceClient(ServiceName.REVIEWS) private readonly reviews: ServiceClient) {}

  @Post('reviews')
  create(@CurrentUser('id') authorId: string, @Body() dto: CreateReviewDto): Promise<Review> {
    return this.reviews.send(ReviewsPatterns.CREATE, { authorId, data: dto });
  }

  @Public()
  @Get('users/:id/reviews')
  list(@Param('id', ParseUUIDPipe) subjectId: string): Promise<Review[]> {
    return this.reviews.send(ReviewsPatterns.LIST_FOR_USER, { subjectId });
  }

  @Public()
  @Get('users/:id/rating')
  rating(@Param('id', ParseUUIDPipe) subjectId: string): Promise<RatingSummary> {
    return this.reviews.send(ReviewsPatterns.SUMMARY, { subjectId });
  }
}
