import { Body, Get, Param, ParseEnumPipe, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import {
  ServiceName,
  VerificationDecisionDto,
  VerificationPatterns,
  VerificationStatus,
  type VerificationRequest,
} from '@app/contracts';
import { AdminController } from '../admin-controller.decorator';

@AdminController('verification')
export class VerificationAdminController {
  constructor(
    @InjectServiceClient(ServiceName.VERIFICATION) private readonly verification: ServiceClient,
  ) {}

  @Get('requests')
  @ApiQuery({ name: 'status', enum: VerificationStatus, required: false })
  list(
    @Query('status', new ParseEnumPipe(VerificationStatus, { optional: true }))
    status?: VerificationStatus,
  ): Promise<VerificationRequest[]> {
    return this.verification.send(VerificationPatterns.LIST, { status });
  }

  @Post('requests/:id/decision')
  decide(
    @CurrentUser('id') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VerificationDecisionDto,
  ): Promise<VerificationRequest> {
    return this.verification.send(VerificationPatterns.DECIDE, { adminId, id, data: dto });
  }
}
