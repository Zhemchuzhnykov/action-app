import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import { CreateReportDto, ModerationPatterns, ServiceName, type Report } from '@app/contracts';

@ApiTags('trust')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(
    @InjectServiceClient(ServiceName.MODERATION) private readonly moderation: ServiceClient,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Report a scam, spam or abusive content/user' })
  report(@CurrentUser('id') reporterId: string, @Body() dto: CreateReportDto): Promise<Report> {
    return this.moderation.send(ModerationPatterns.REPORT, { reporterId, data: dto });
  }
}
