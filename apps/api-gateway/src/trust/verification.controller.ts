import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import {
  ServiceName,
  SubmitVerificationDto,
  VerificationPatterns,
  type VerificationRequest,
} from '@app/contracts';

@ApiTags('trust')
@ApiBearerAuth()
@Controller('verification')
export class VerificationController {
  constructor(
    @InjectServiceClient(ServiceName.VERIFICATION) private readonly verification: ServiceClient,
  ) {}

  @Post('requests')
  @ApiOperation({ summary: 'Ask for a verified badge (links are checked automatically)' })
  submit(
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitVerificationDto,
  ): Promise<VerificationRequest> {
    return this.verification.send(VerificationPatterns.SUBMIT, { userId, data: dto });
  }

  @Get('me')
  mine(@CurrentUser('id') userId: string): Promise<VerificationRequest[]> {
    return this.verification.send(VerificationPatterns.GET_MINE, { userId });
  }
}
