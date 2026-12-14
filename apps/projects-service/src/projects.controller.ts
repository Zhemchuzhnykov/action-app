import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  ProjectsPatterns,
  type AddMemberDto,
  type CreateProjectDto,
  type ListProjectsQueryDto,
  type OpenPositionDto,
  type Paginated,
  type Project,
} from '@app/contracts';
import { ProjectsService } from './projects.service';

@Controller()
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @MessagePattern(ProjectsPatterns.CREATE)
  create(@Payload() p: { ownerId: string; data: CreateProjectDto }): Promise<Project> {
    return this.projectsService.create(p.ownerId, p.data);
  }

  @MessagePattern(ProjectsPatterns.LIST)
  list(@Payload() query: ListProjectsQueryDto): Promise<Paginated<Project>> {
    return this.projectsService.list(query);
  }

  @MessagePattern(ProjectsPatterns.GET)
  get(@Payload('id') id: string): Promise<Project> {
    return this.projectsService.get(id);
  }

  @MessagePattern(ProjectsPatterns.ADD_MEMBER)
  addMember(
    @Payload() p: { id: string; requesterId: string; data: AddMemberDto },
  ): Promise<Project> {
    return this.projectsService.addMember(p.id, p.requesterId, p.data);
  }

  @MessagePattern(ProjectsPatterns.OPEN_POSITION)
  openPosition(
    @Payload() p: { id: string; requesterId: string; data: OpenPositionDto },
  ): Promise<Project> {
    return this.projectsService.openPosition(p.id, p.requesterId, p.data);
  }
}
