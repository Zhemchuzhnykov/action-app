import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  VerificationPatterns,
  type SubmitVerificationDto,
  type VerificationDecisionDto,
  type VerificationRequest,
  type VerificationStatus,
} from '@app/contracts';
import { VerificationService } from './verification.service';

@Controller()
export class VerificationController {
  constructor(private readonly verification: VerificationService) {}

  @MessagePattern(VerificationPatterns.SUBMIT)
  submit(
    @Payload() p: { userId: string; data: SubmitVerificationDto },
  ): Promise<VerificationRequest> {
    return this.verification.submit(p.userId, p.data);
  }

  @MessagePattern(VerificationPatterns.GET_MINE)
  getMine(@Payload('userId') userId: string): Promise<VerificationRequest[]> {
    return this.verification.getMine(userId);
  }

  @MessagePattern(VerificationPatterns.LIST)
  list(@Payload() p: { status?: VerificationStatus }): Promise<VerificationRequest[]> {
    return this.verification.list(p.status);
  }

  @MessagePattern(VerificationPatterns.DECIDE)
  decide(
    @Payload() p: { adminId: string; id: string; data: VerificationDecisionDto },
  ): Promise<VerificationRequest> {
    return this.verification.decide(p.adminId, p.id, p.data);
  }
}
