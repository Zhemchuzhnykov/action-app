/**
 * @Controller() with no prefix: the routes below spell out full paths, because
 * applications live under two resources (/castings/:id/applications and
 * /applications/...).
 */
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import {
  ApplicationsPatterns,
  ApplyDto,
  ChangeApplicationStatusDto,
  ServiceName,
  type AuthUser,
  type JobApplication,
} from '@app/contracts';

@ApiTags('applications')
@ApiBearerAuth()
@Controller()
export class ApplicationsController {
  constructor(
    @InjectServiceClient(ServiceName.APPLICATIONS) private readonly applications: ServiceClient,
  ) {}

  @Post('castings/:castingId/applications')
  @ApiOperation({ summary: 'Apply to a casting' })
  apply(
    @Param('castingId', ParseUUIDPipe) castingId: string,
    @CurrentUser() applicant: AuthUser,
    @Body() dto: ApplyDto,
  ): Promise<JobApplication> {
    return this.applications.send(ApplicationsPatterns.APPLY, { applicant, castingId, data: dto });
  }

  @Get('castings/:castingId/applications')
  @ApiOperation({ summary: 'Applications to my casting (owner only)' })
  listForCasting(
    @Param('castingId', ParseUUIDPipe) castingId: string,
    @CurrentUser() requester: AuthUser,
  ): Promise<JobApplication[]> {
    return this.applications.send(ApplicationsPatterns.LIST_FOR_CASTING, { requester, castingId });
  }

  @Get('applications/me')
  @ApiOperation({ summary: 'My applications and their status' })
  listMine(@CurrentUser('id') applicantId: string): Promise<JobApplication[]> {
    return this.applications.send(ApplicationsPatterns.LIST_MINE, { applicantId });
  }

  @Patch('applications/:id/status')
  @ApiOperation({ summary: 'Shortlist / accept / reject (owner) or withdraw (applicant)' })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthUser,
    @Body() dto: ChangeApplicationStatusDto,
  ): Promise<JobApplication> {
    return this.applications.send(ApplicationsPatterns.CHANGE_STATUS, {
      actor,
      id,
      status: dto.status,
    });
  }
}
