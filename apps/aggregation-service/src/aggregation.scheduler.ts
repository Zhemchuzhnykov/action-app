/**
 * =============================================================================
 *  TASK SCHEDULING with @nestjs/schedule
 * =============================================================================
 *  @Cron(expression)   run on a cron schedule ("0 *\/30 * * * *" = every 30 min;
 *                      the CronExpression enum has readable presets)
 *  @Interval(ms)       run every N milliseconds
 *  @Timeout(ms)        run once, N milliseconds after startup
 *
 * The decorated method lives on an ordinary provider. ScheduleModule.forRoot()
 * (imported in AggregationModule) discovers these decorators at startup.
 * For dynamic schedules, inject SchedulerRegistry and add/remove jobs at runtime.
 *
 * Caution: with several replicas of this service, EVERY replica runs the cron.
 * In production you would use a distributed lock or let a queue (BullMQ
 * repeatable jobs) own the schedule.
 */
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AggregationService } from './aggregation.service';

@Injectable()
export class AggregationScheduler {
  constructor(
    private readonly aggregation: AggregationService,
    private readonly config: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_30_MINUTES, { name: 'aggregation-crawl' })
  async crawlAllSources(): Promise<void> {
    if (this.config.get<string>('AGGREGATION_SCHEDULE_ENABLED', 'true') !== 'true') {
      return;
    }
    await this.aggregation.enqueueAll('schedule');
  }
}
