import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  ApplicationsPatterns,
  type ApplicationStatus,
  type ApplyDto,
  type AuthUser,
  type JobApplication,
} from '@app/contracts';
import { ApplicationsService } from './applications.service';

@Controller()
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @MessagePattern(ApplicationsPatterns.APPLY)
  apply(
    @Payload() p: { applicant: AuthUser; castingId: string; data: ApplyDto },
  ): Promise<JobApplication> {
    return this.applicationsService.apply(p.applicant, p.castingId, p.data);
  }

  @MessagePattern(ApplicationsPatterns.LIST_FOR_CASTING)
  listForCasting(
    @Payload() p: { requester: AuthUser; castingId: string },
  ): Promise<JobApplication[]> {
    return this.applicationsService.listForCasting(p.requester, p.castingId);
  }

  @MessagePattern(ApplicationsPatterns.LIST_MINE)
  listMine(@Payload('applicantId') applicantId: string): Promise<JobApplication[]> {
    return this.applicationsService.listMine(applicantId);
  }

  @MessagePattern(ApplicationsPatterns.CHANGE_STATUS)
  changeStatus(
    @Payload() p: { actor: AuthUser; id: string; status: ApplicationStatus },
  ): Promise<JobApplication> {
    return this.applicationsService.changeStatus(p.actor, p.id, p.status);
  }
}
