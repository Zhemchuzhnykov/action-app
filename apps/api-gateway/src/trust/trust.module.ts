/**
 * One module may group several related controllers and talk to several
 * services: trust = verification + reports (moderation) + reviews.
 */
import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { VerificationController } from './verification.controller';
import { ReportsController } from './reports.controller';
import { ReviewsController } from './reviews.controller';

@Module({
  imports: [
    ServiceClientsModule.register([
      ServiceName.VERIFICATION,
      ServiceName.MODERATION,
      ServiceName.REVIEWS,
    ]),
  ],
  controllers: [VerificationController, ReportsController, ReviewsController],
})
export class TrustModule {}
