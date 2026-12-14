/**
 * recommendation-service: matching and boost-aware feed ranking.
 *
 * Like search-service it keeps its own read model built from events (profiles,
 * open castings, active boosts). RankingStrategy is a port: rules first, then
 * ML or embeddings, as the architecture document suggests.
 */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { RankingStrategy, RulesRankingStrategy } from './ranking.strategy';
import { RecommendationController } from './recommendation.controller';
import { RecommendationService } from './recommendation.service';
import { InMemoryReadModel, ReadModel } from './read-model';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.RECOMMENDATION }),
    HealthModule.register(ServiceName.RECOMMENDATION),
  ],
  controllers: [RecommendationController],
  providers: [
    RecommendationService,
    { provide: RankingStrategy, useClass: RulesRankingStrategy },
    { provide: ReadModel, useClass: InMemoryReadModel },
  ],
})
export class RecommendationModule {}
