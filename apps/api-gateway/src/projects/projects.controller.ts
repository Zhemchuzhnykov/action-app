import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, Public, Roles, ServiceClient } from '@app/common';
import {
  AddMemberDto,
  CreateProjectDto,
  ListProjectsQueryDto,
  OpenPositionDto,
  ProjectsPatterns,
  ServiceName,
  type Paginated,
  type Project,
} from '@app/contracts';
import { OPPORTUNITY_OWNER_ROLES } from '../castings/castings.controller';

@ApiTags('projects')
@ApiBearerAuth()
@Controller('projects')
export class ProjectsController {
  constructor(
    @InjectServiceClient(ServiceName.PROJECTS) private readonly projects: ServiceClient,
  ) {}

  @Post()
  @Roles(OPPORTUNITY_OWNER_ROLES)
  @ApiOperation({ summary: 'Create a project card' })
  create(@CurrentUser('id') ownerId: string, @Body() dto: CreateProjectDto): Promise<Project> {
    return this.projects.send(ProjectsPatterns.CREATE, { ownerId, data: dto });
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Browse projects looking for talent' })
  list(@Query() query: ListProjectsQueryDto): Promise<Paginated<Project>> {
    return this.projects.send(ProjectsPatterns.LIST, query);
  }

  @Public()
  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<Project> {
    return this.projects.send(ProjectsPatterns.GET, { id });
  }

  @Post(':id/members')
  @ApiOperation({ summary: 'Add a team member (owner only)' })
  addMember(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') requesterId: string,
    @Body() dto: AddMemberDto,
  ): Promise<Project> {
    return this.projects.send(ProjectsPatterns.ADD_MEMBER, { id, requesterId, data: dto });
  }

  @Post(':id/positions')
  @ApiOperation({ summary: 'Open a position on the team (owner only)' })
  openPosition(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') requesterId: string,
    @Body() dto: OpenPositionDto,
  ): Promise<Project> {
    return this.projects.send(ProjectsPatterns.OPEN_POSITION, { id, requesterId, data: dto });
  }
}
