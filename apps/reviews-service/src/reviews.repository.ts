import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { Review } from '@app/contracts';

export abstract class ReviewsRepository extends Repository<Review> {}

@Injectable()
export class InMemoryReviewsRepository
  extends InMemoryRepository<Review>
  implements ReviewsRepository {}
