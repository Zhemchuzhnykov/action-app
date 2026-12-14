/**
 * moderation-service: review queue, automatic scam/spam detection, user
 * reports and blocking. The "trust layer" at the heart of the pitch.
 *
 * Every new casting passes through here (castings.casting.submitted). Low-risk
 * ones are approved automatically; risky ones wait in the queue for a human.
 */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ModerationController } from './moderation.controller';
import {
  BlocksRepository,
  InMemoryBlocksRepository,
  InMemoryModerationItemsRepository,
  InMemoryReportsRepository,
  ModerationItemsRepository,
  ReportsRepository,
} from './moderation.repository';
import { ModerationService } from './moderation.service';
import { RuleBasedScamDetector, ScamDetector } from './scam-detector';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.MODERATION }),
    HealthModule.register(ServiceName.MODERATION),
  ],
  controllers: [ModerationController],
  providers: [
    ModerationService,
    { provide: ScamDetector, useClass: RuleBasedScamDetector },
    { provide: ModerationItemsRepository, useClass: InMemoryModerationItemsRepository },
    { provide: ReportsRepository, useClass: InMemoryReportsRepository },
    { provide: BlocksRepository, useClass: InMemoryBlocksRepository },
  ],
})
export class ModerationModule {}
