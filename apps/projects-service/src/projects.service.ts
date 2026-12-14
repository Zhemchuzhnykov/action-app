import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventBus, newId, nowIso, paginate } from '@app/common';
import {
  Events,
  ProjectStatus,
  type AddMemberDto,
  type CreateProjectDto,
  type ListProjectsQueryDto,
  type OpenPositionDto,
  type Paginated,
  type Project,
} from '@app/contracts';
import { ProjectsRepository } from './projects.repository';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly projects: ProjectsRepository,
    private readonly events: EventBus,
  ) {}

  async create(ownerId: string, dto: CreateProjectDto): Promise<Project> {
    const project: Project = {
      id: newId(),
      ownerId,
      title: dto.title,
      description: dto.description,
      location: dto.location,
      status: dto.status ?? ProjectStatus.PLANNING,
      // The owner is automatically the first team member.
      members: [{ userId: ownerId, title: 'Owner', joinedAt: nowIso() }],
      positions: [],
      createdAt: nowIso(),
    };
    await this.projects.save(project);
    await this.events.publish(Events.PROJECT_CREATED, { project });
    return project;
  }

  async list(query: ListProjectsQueryDto): Promise<Paginated<Project>> {
    const items = await this.projects.findMany(
      (p) =>
        (!query.status || p.status === query.status) &&
        (!query.ownerId || p.ownerId === query.ownerId),
    );
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return paginate(items, query.limit, query.offset);
  }

  async get(id: string): Promise<Project> {
    const project = await this.projects.findById(id);
    if (!project) {
      throw new NotFoundException(`Project ${id} not found`);
    }
    return project;
  }

  async addMember(projectId: string, requesterId: string, dto: AddMemberDto): Promise<Project> {
    const project = await this.getOwned(projectId, requesterId);
    if (project.members.some((m) => m.userId === dto.userId)) {
      throw new ConflictException('This person is already a member of the project');
    }
    project.members.push({ userId: dto.userId, title: dto.title, joinedAt: nowIso() });
    return this.projects.save(project);
  }

  async openPosition(
    projectId: string,
    requesterId: string,
    dto: OpenPositionDto,
  ): Promise<Project> {
    const project = await this.getOwned(projectId, requesterId);
    const position = { id: newId(), ...dto, isFilled: false };
    project.positions.push(position);
    await this.projects.save(project);
    await this.events.publish(Events.PROJECT_POSITION_OPENED, { project, positionId: position.id });
    return project;
  }

  private async getOwned(projectId: string, requesterId: string): Promise<Project> {
    const project = await this.get(projectId);
    if (project.ownerId !== requesterId) {
      throw new ForbiddenException('Only the project owner can change the team');
    }
    return project;
  }
}
