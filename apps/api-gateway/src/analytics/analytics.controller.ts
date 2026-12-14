import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, Public, ServiceClient } from '@app/common';
import { AnalyticsPatterns, ServiceName, TrackEventDto } from '@app/contracts';

@ApiTags('analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(
    @InjectServiceClient(ServiceName.ANALYTICS) private readonly analytics: ServiceClient,
  ) {}

  /** Public so anonymous visitors are counted too; a token adds the user id. */
  @Public()
  @Post('events')
  @HttpCode(202)
  @ApiOperation({ summary: 'Track a product event (page view, click...)' })
  track(@CurrentUser('id') userId: string | undefined, @Body() dto: TrackEventDto) {
    return this.analytics.send(AnalyticsPatterns.TRACK, { userId, data: dto });
  }
}
