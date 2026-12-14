/**
 * =============================================================================
 *  aggregation-service: source connectors, scheduler and queue
 * =============================================================================
 * Pulls posts from external channels (Telegram, Facebook, Instagram, partner
 * feeds) on a schedule and hands each raw post to parser-service via the
 * "aggregation.post.ingested" event.
 *
 * New NestJS concepts in this service:
 *
 *  - ScheduleModule.forRoot() (@nestjs/schedule) enables the @Cron(),
 *    @Interval() and @Timeout() decorators (see aggregation.scheduler.ts).
 *
 *  - MULTI-PROVIDER via a factory: each connector is its own provider, and
 *    SOURCE_CONNECTORS collects them all into one array. Adding a new source
 *    (e.g. a TikTok connector) = write the class + add it to two lists below.
 *
 *  - FACTORY PROVIDER for the job queue, registered under a Symbol token.
 */
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { EventBusModule, HealthModule, InMemoryJobQueue, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { AggregationController } from './aggregation.controller';
import { AggregationScheduler } from './aggregation.scheduler';
import { AggregationService, CRAWL_QUEUE, type CrawlJob } from './aggregation.service';
import { FacebookConnector } from './connectors/facebook.connector';
import { InstagramConnector } from './connectors/instagram.connector';
import { PartnerFeedConnector } from './connectors/partner-feed.connector';
import { SOURCE_CONNECTORS, type SourceConnector } from './connectors/source-connector';
import { TelegramConnector } from './connectors/telegram.connector';
import { InMemorySourcesRepository, SourcesRepository } from './sources.repository';

const CONNECTOR_CLASSES = [
  TelegramConnector,
  FacebookConnector,
  InstagramConnector,
  PartnerFeedConnector,
];

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.AGGREGATION }),
    HealthModule.register(ServiceName.AGGREGATION),
    ScheduleModule.forRoot(),
  ],
  controllers: [AggregationController],
  providers: [
    AggregationService,
    AggregationScheduler,
    { provide: SourcesRepository, useClass: InMemorySourcesRepository },
    ...CONNECTOR_CLASSES,
    {
      provide: SOURCE_CONNECTORS,
      // `inject` lists the providers NestJS resolves and passes, in order, to
      // the factory function.
      inject: CONNECTOR_CLASSES,
      useFactory: (...connectors: SourceConnector[]) => connectors,
    },
    {
      provide: CRAWL_QUEUE,
      useFactory: () => new InMemoryJobQueue<CrawlJob>('crawl'),
    },
  ],
})
export class AggregationModule {}
