import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventBus, InjectServiceClient, newId, nowIso, ServiceClient } from '@app/common';
import {
  ApplicationStatus,
  CastingsPatterns,
  CastingStatus,
  Events,
  ServiceName,
  UserRole,
  type ApplyDto,
  type AuthUser,
  type Casting,
  type JobApplication,
} from '@app/contracts';
import { canTransition, type ApplicationActor } from './application-status.policy';
import { ApplicationsRepository } from './applications.repository';

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly applications: ApplicationsRepository,
    private readonly events: EventBus,
    // A client for castings-service, provided by ServiceClientsModule.
    @InjectServiceClient(ServiceName.CASTINGS) private readonly castings: ServiceClient,
  ) {}

  async apply(applicant: AuthUser, castingId: string, dto: ApplyDto): Promise<JobApplication> {
    // Synchronous call to another service. If castings-service answers 404,
    // ServiceClient throws a NotFoundException here, our exception filter
    // forwards it, and the user sees a 404: errors flow back through the chain.
    const casting = await this.castings.send<Casting>(CastingsPatterns.GET, {
      id: castingId,
      viewer: applicant,
    });
    if (casting.status !== CastingStatus.PUBLISHED) {
      throw new BadRequestException('This casting is not open for applications');
    }
    if (casting.ownerId === applicant.id) {
      throw new BadRequestException('You cannot apply to your own casting');
    }
    const [existing] = await this.applications.findMany(
      (a) => a.castingId === castingId && a.applicantId === applicant.id,
    );
    if (existing) {
      throw new ConflictException('You have already applied to this casting');
    }
    const application: JobApplication = {
      id: newId(),
      castingId,
      castingTitle: casting.title,
      castingOwnerId: casting.ownerId,
      applicantId: applicant.id,
      coverLetter: dto.coverLetter,
      status: ApplicationStatus.SUBMITTED,
      history: [{ status: ApplicationStatus.SUBMITTED, at: nowIso(), by: applicant.id }],
      createdAt: nowIso(),
    };
    await this.applications.save(application);
    await this.events.publish(Events.APPLICATION_SUBMITTED, { application });
    return application;
  }

  async listForCasting(requester: AuthUser, castingId: string): Promise<JobApplication[]> {
    const casting = await this.castings.send<Casting>(CastingsPatterns.GET, {
      id: castingId,
      viewer: requester,
    });
    if (casting.ownerId !== requester.id && requester.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only the casting owner can see its applications');
    }
    return this.applications.findMany((a) => a.castingId === castingId);
  }

  listMine(applicantId: string): Promise<JobApplication[]> {
    return this.applications.findMany((a) => a.applicantId === applicantId);
  }

  async changeStatus(
    actor: AuthUser,
    applicationId: string,
    status: ApplicationStatus,
  ): Promise<JobApplication> {
    const application = await this.applications.findById(applicationId);
    if (!application) {
      throw new NotFoundException(`Application ${applicationId} not found`);
    }
    const role: ApplicationActor | undefined =
      application.castingOwnerId === actor.id
        ? 'casting_owner'
        : application.applicantId === actor.id
          ? 'applicant'
          : undefined;
    if (!role) {
      throw new ForbiddenException('You are not part of this application');
    }
    if (!canTransition(role, application.status, status)) {
      throw new BadRequestException(
        `Cannot change status from "${application.status}" to "${status}"`,
      );
    }
    const previousStatus = application.status;
    application.status = status;
    application.history.push({ status, at: nowIso(), by: actor.id });
    await this.applications.save(application);
    await this.events.publish(Events.APPLICATION_STATUS_CHANGED, { application, previousStatus });
    return application;
  }
}
