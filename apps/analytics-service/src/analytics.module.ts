/**
 * analytics-service: product analytics and event tracking.
 *
 * Collects two kinds of data:
 *  - client events sent through the API (page views, clicks): AnalyticsPatterns.TRACK
 *  - domain events from other services (sign-ups, publications, payments)
 * and reports progress towards the 2026 targets from the pitch deck.
 *
 * AnalyticsStore is a port; in production events would flow to a warehouse
 * (BigQuery, ClickHouse, Snowflake) or a product-analytics tool.
 */
import { Module } from '@nestjs/common';
import { HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { AnalyticsStore, InMemoryAnalyticsStore } from './analytics.store';

@Module({
  imports: [SharedConfigModule.forRoot(), HealthModule.register(ServiceName.ANALYTICS)],
  controllers: [AnalyticsController],
  providers: [AnalyticsService, { provide: AnalyticsStore, useClass: InMemoryAnalyticsStore }],
})
export class AnalyticsModule {}
