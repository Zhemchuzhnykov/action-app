import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { EventBus, newId, nowIso } from '@app/common';
import { Events, type CreateReviewDto, type RatingSummary, type Review } from '@app/contracts';
import { ReviewsRepository } from './reviews.repository';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly reviews: ReviewsRepository,
    private readonly events: EventBus,
  ) {}

  // TODO (future): allow reviews only between people who actually worked
  // together, e.g. by asking applications-service for an accepted application.
  async create(authorId: string, dto: CreateReviewDto): Promise<Review> {
    if (dto.subjectId === authorId) {
      throw new BadRequestException('You cannot review yourself');
    }
    const duplicate = await this.reviews.count(
      (r) =>
        r.authorId === authorId && r.subjectId === dto.subjectId && r.projectId === dto.projectId,
    );
    if (duplicate) {
      throw new ConflictException('You have already reviewed this person for this project');
    }
    const review: Review = { id: newId(), authorId, ...dto, createdAt: nowIso() };
    await this.reviews.save(review);
    await this.events.publish(Events.REVIEW_CREATED, { review });
    return review;
  }

  async listForUser(subjectId: string): Promise<Review[]> {
    const items = await this.reviews.findMany((r) => r.subjectId === subjectId);
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async summary(subjectId: string): Promise<RatingSummary> {
    const items = await this.reviews.findMany((r) => r.subjectId === subjectId);
    const total = items.reduce((sum, r) => sum + r.rating, 0);
    return {
      subjectId,
      count: items.length,
      average: items.length ? Math.round((total / items.length) * 100) / 100 : 0,
    };
  }
}
