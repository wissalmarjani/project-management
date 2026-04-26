import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { RolesGuard } from 'src/common/guards/roles.guard';
import type { JwtUser } from 'src/common/types/jwt-user';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AddProjectMemberDto } from './dto/add-project-member.dto';
import { CreateEpicDto } from './dto/create-epic.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateStoryDto } from './dto/create-story.dto';
import { UpdateEpicDto } from './dto/update-epic.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateStoryDto } from './dto/update-story.dto';
import { ProjectInsightsService } from './project-insights.service';
import { ProjectsService } from './projects.service';

@Controller('projects')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProjectsController {
  constructor(
    private readonly service: ProjectsService,
    private readonly insights: ProjectInsightsService,
  ) {}

  @Post()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  createProject(@Body() payload: CreateProjectDto) {
    return this.service.createProject(payload);
  }

  @Get()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  findAllProjects(@Req() req: Request & { user: JwtUser }) {
    return this.service.findAllProjects(req.user);
  }

  @Get(':id/members')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  listProjectMembers(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.service.listProjectMembers(id, req.user);
  }

  @Post(':id/members')
  @Roles(Role.Admin)
  addProjectMember(
    @Param('id') id: string,
    @Body() payload: AddProjectMemberDto,
    @Req() req: Request & { user: JwtUser },
  ) {
    return this.service.addProjectMember(id, payload, req.user);
  }

  @Delete(':id/members/:userId')
  @Roles(Role.Admin)
  removeProjectMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Req() req: Request & { user: JwtUser },
  ) {
    return this.service.removeProjectMember(id, userId, req.user);
  }

  @Get(':id/hierarchy')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  findProjectHierarchy(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.service.findProjectHierarchy(id, req.user);
  }

  @Get(':id/health')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  projectHealth(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.insights.getProjectHealth(id, req.user);
  }

  @Get(':id/workload-insights')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  workloadInsights(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.insights.getWorkloadInsights(id, req.user);
  }

  @Get(':id/workload-simulate')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  workloadSimulate(
    @Param('id') id: string,
    @Query('assigneeId') assigneeId: string,
    @Query('extraHours') extraHours: string,
    @Req() req: Request & { user: JwtUser },
  ) {
    return this.insights.simulateExtraLoadForAssignee(id, assigneeId, Number(extraHours) || 0, req.user);
  }

  @Post(':id/planning/baseline')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  snapshotBaseline(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.insights.snapshotBaseline(id, req.user);
  }

  @Get(':id/audit-log')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  projectAuditLog(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.insights.getAuditLog(id, req.user);
  }

  @Get(':id')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  findProjectById(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.service.findProjectById(id, req.user);
  }

  @Patch(':id')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  updateProject(
    @Param('id') id: string,
    @Body() payload: UpdateProjectDto,
    @Req() req: Request & { user: JwtUser },
  ) {
    return this.service.updateProject(id, payload, req.user);
  }

  @Delete(':id')
  @Roles(Role.Admin, Role.Manager)
  deleteProject(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.service.deleteProject(id, req.user);
  }

  @Post('epics')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  createEpic(@Body() payload: CreateEpicDto, @Req() req: Request & { user: JwtUser }) {
    return this.service.createEpic(payload, req.user);
  }

  @Patch('epics/:id')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  updateEpic(
    @Param('id') id: string,
    @Body() payload: UpdateEpicDto,
    @Req() req: Request & { user: JwtUser },
  ) {
    return this.service.updateEpic(id, payload, req.user);
  }

  @Delete('epics/:id')
  @Roles(Role.Admin, Role.Manager)
  deleteEpic(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.service.deleteEpic(id, req.user);
  }

  @Post('stories')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  createStory(@Body() payload: CreateStoryDto, @Req() req: Request & { user: JwtUser }) {
    return this.service.createStory(payload, req.user);
  }

  @Patch('stories/:id')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  updateStory(
    @Param('id') id: string,
    @Body() payload: UpdateStoryDto,
    @Req() req: Request & { user: JwtUser },
  ) {
    return this.service.updateStory(id, payload, req.user);
  }

  @Delete('stories/:id')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  deleteStory(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.service.deleteStory(id, req.user);
  }
}
