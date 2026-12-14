import { Get } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { InjectServiceClient, ServiceClient } from '@app/common';
import { AnalyticsPatterns, ServiceName, type AnalyticsSummary } from '@app/contracts';
import { AdminController } from '../admin-controller.decorator';

@AdminController('analytics')
export class AnalyticsAdminController {
  constructor(
    @InjectServiceClient(ServiceName.ANALYTICS) private readonly analytics: ServiceClient,
  ) {}

  @Get('summary')
  @ApiOperation({ summary: 'Key metrics vs. the 2026 targets' })
  summary(): Promise<AnalyticsSummary> {
    return this.analytics.send(AnalyticsPatterns.SUMMARY, {});
  }
}
