import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventBus, newId, nowIso } from '@app/common';
import {
  Events,
  VerificationKind,
  VerificationStatus,
  type SubmitVerificationDto,
  type VerificationDecisionDto,
  type VerificationRequest,
} from '@app/contracts';
import { IdentityProvider } from './identity.provider';
import { LinkChecker } from './link-checker';
import { VerificationRepository } from './verification.repository';

@Injectable()
export class VerificationService {
  constructor(
    private readonly requests: VerificationRepository,
    private readonly linkChecker: LinkChecker,
    private readonly identity: IdentityProvider,
    private readonly events: EventBus,
  ) {}

  async submit(userId: string, dto: SubmitVerificationDto): Promise<VerificationRequest> {
    const [pending] = await this.requests.findMany(
      (r) => r.userId === userId && r.status === VerificationStatus.PENDING,
    );
    if (pending) {
      throw new ConflictException('You already have a verification request in review');
    }
    const checks = this.linkChecker.check(dto.links);
    if (dto.kind === VerificationKind.IDENTITY) {
      checks.push(...(await this.identity.startCheck(userId)));
    }
    // Links-only requests whose every check passed are verified automatically;
    // anything else waits for a moderator.
    const autoVerified =
      dto.kind === VerificationKind.LINKS && checks.length > 0 && checks.every((c) => c.passed);
    const request: VerificationRequest = {
      id: newId(),
      userId,
      kind: dto.kind,
      links: dto.links,
      status: autoVerified ? VerificationStatus.VERIFIED : VerificationStatus.PENDING,
      checks,
      createdAt: nowIso(),
    };
    await this.requests.save(request);
    if (autoVerified) {
      await this.events.publish(Events.VERIFICATION_STATUS_CHANGED, {
        userId,
        status: VerificationStatus.VERIFIED,
      });
    }
    return request;
  }

  getMine(userId: string): Promise<VerificationRequest[]> {
    return this.requests.findMany((r) => r.userId === userId);
  }

  list(status?: VerificationStatus): Promise<VerificationRequest[]> {
    return this.requests.findMany((r) => !status || r.status === status);
  }

  async decide(
    adminId: string,
    id: string,
    dto: VerificationDecisionDto,
  ): Promise<VerificationRequest> {
    const request = await this.requests.findById(id);
    if (!request) throw new NotFoundException(`Verification request ${id} not found`);
    if (request.status !== VerificationStatus.PENDING) {
      throw new ConflictException('This request was already decided');
    }
    request.status = dto.approve ? VerificationStatus.VERIFIED : VerificationStatus.REJECTED;
    request.reviewedBy = adminId;
    request.note = dto.note;
    await this.requests.save(request);
    await this.events.publish(Events.VERIFICATION_STATUS_CHANGED, {
      userId: request.userId,
      status: request.status,
    });
    return request;
  }
}
