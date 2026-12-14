import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { AggregationPatterns, type AggregationSource } from '@app/contracts';
import { AggregationService } from './aggregation.service';

@Controller()
export class AggregationController {
  constructor(private readonly aggregation: AggregationService) {}

  @MessagePattern(AggregationPatterns.LIST_SOURCES)
  listSources(): Promise<AggregationSource[]> {
    return this.aggregation.listSources();
  }

  /** Admin "crawl now" button (admin-api -> here). */
  @MessagePattern(AggregationPatterns.RUN_NOW)
  runNow(): Promise<{ queued: number }> {
    return this.aggregation.enqueueAll('manual run');
  }
}
