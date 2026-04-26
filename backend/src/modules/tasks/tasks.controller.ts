import {
  BadRequestException,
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
import { AutomationEngineService } from '../automation/automation-engine.service';
import { AuditLogService } from '../audit/audit-log.service';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { RolesGuard } from 'src/common/guards/roles.guard';
import type { JwtUser } from 'src/common/types/jwt-user';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateTagDto } from '../tags/dto/create-tag.dto';
import { TagsService } from '../tags/tags.service';
import { WorkflowService } from '../workflow/workflow.service';
import { WorkflowTransitionDto } from '../workflow/dto/workflow-transition.dto';
import { AddTagToTaskDto } from './dto/add-tag-to-task.dto';
import { AssignTaskDto } from './dto/assign-task.dto';
import { PlanShiftDto } from './dto/plan-shift.dto';
import { CreateSubTaskDto } from './dto/create-sub-task.dto';
import { CreateTaskDependencyDto } from './dto/create-task-dependency.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskSearchDto } from './dto/task-search.dto';
import { UpdateSubTaskDto } from './dto/update-sub-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { SubTasksService } from './sub-tasks.service';
import { TaskDependenciesService } from './task-dependencies.service';
import { TaskPlanningService } from './task-planning.service';
import { TaskSearchService } from './task-search.service';
import { TasksService } from './tasks.service';

@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TasksController {
  constructor(
    private readonly service: TasksService,
    private readonly subTasksService: SubTasksService,
    private readonly taskDependenciesService: TaskDependenciesService,
    private readonly workflow: WorkflowService,
    private readonly automation: AutomationEngineService,
    private readonly audit: AuditLogService,
    private readonly planning: TaskPlanningService,
    private readonly search: TaskSearchService,
    private readonly tags: TagsService,
  ) {}

  @Post()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  create(@Body() payload: CreateTaskDto, @Req() req: Request & { user: JwtUser }) {
    return this.service.create(payload, req.user);
  }

  @Get()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  findAll(@Query('projectId') projectId: string | undefined, @Req() req: Request & { user: JwtUser }) {
    return this.service.findAll(projectId, req.user);
  }

  @Post('search')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  taskSearch(@Body() body: TaskSearchDto, @Req() req: Request & { user: JwtUser }) {
    return this.search.search(body, req.user);
  }

  @Get('workflow-definition')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  workflowDefinition(@Query('projectId') projectId: string | undefined, @Req() req: Request & { user: JwtUser }) {
    if (!projectId) throw new BadRequestException('Query parameter projectId is required');
    return this.workflow.getDefinitionForProject(projectId, req.user);
  }

  @Post('tags/definitions')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  createTagDefinition(@Body() dto: CreateTagDto, @Req() req: Request & { user: JwtUser }) {
    return this.tags.createTag(dto.projectId, dto.name, dto.color, req.user);
  }

  @Get('tags/definitions')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  listTagDefinitions(@Query('projectId') projectId: string | undefined, @Req() req: Request & { user: JwtUser }) {
    if (!projectId) throw new BadRequestException('Query parameter projectId is required');
    return this.tags.listProjectTags(projectId, req.user);
  }

  @Get('planning/critical-path')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  criticalPath(@Query('projectId') projectId: string | undefined, @Req() req: Request & { user: JwtUser }) {
    if (!projectId) throw new BadRequestException('Query parameter projectId is required');
    return this.taskDependenciesService.getCriticalPath(projectId, req.user);
  }

  @Get('dependencies/graph')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  dependencyGraph(@Query('projectId') projectId: string | undefined, @Req() req: Request & { user: JwtUser }) {
    if (!projectId) throw new BadRequestException('Query parameter projectId is required');
    return this.taskDependenciesService.getGraph(projectId, req.user);
  }

  @Post('dependencies')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  createDependency(@Body() payload: CreateTaskDependencyDto, @Req() req: Request & { user: JwtUser }) {
    return this.taskDependenciesService.create(payload, req.user);
  }

  @Delete('dependencies/:dependencyId')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  removeDependency(@Param('dependencyId') dependencyId: string, @Req() req: Request & { user: JwtUser }) {
    return this.taskDependenciesService.remove(dependencyId, req.user);
  }

  @Post(':id/workflow-transition')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  async workflowTransition(
    @Param('id') id: string,
    @Body() dto: WorkflowTransitionDto,
    @Req() req: Request & { user: JwtUser },
  ) {
    const before = await this.service.findOne(id, req.user);
    const fromKey = this.workflow.getEffectiveStateKey(before);
    const task = await this.workflow.applyTransition(id, dto.toStateKey, req.user, dto.comment);
    await this.automation.dispatchTaskEvent(task, 'transition', {
      fromStateKey: fromKey,
      toStateKey: dto.toStateKey,
    });
    await this.audit.log({
      projectId: task.projectId,
      entityType: 'Task',
      entityId: task.id,
      action: 'WORKFLOW_TRANSITION',
      summary: `Workflow : ${fromKey} → ${dto.toStateKey}${dto.comment ? ` (${dto.comment})` : ''}`,
      payload: { fromStateKey: fromKey, toStateKey: dto.toStateKey },
      actorUserId: req.user.id,
    });
    return task;
  }

  @Post(':id/plan-shift')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  planShift(@Param('id') id: string, @Body() body: PlanShiftDto, @Req() req: Request & { user: JwtUser }) {
    return this.planning.shiftTaskDates(id, body.deltaDays, req.user, body.cascade ?? false);
  }

  @Get(':id/audit-log')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  async taskAudit(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    const task = await this.service.findOne(id, req.user);
    return this.audit.listForEntity('Task', task.id);
  }

  @Post(':id/tags')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  addTag(@Param('id') id: string, @Body() dto: AddTagToTaskDto, @Req() req: Request & { user: JwtUser }) {
    return this.tags.addTagToTask(id, dto.tagId, req.user);
  }

  @Delete(':id/tags/:tagId')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  removeTag(@Param('id') id: string, @Param('tagId') tagId: string, @Req() req: Request & { user: JwtUser }) {
    return this.tags.removeTagFromTask(id, tagId, req.user);
  }

  @Get(':taskId/subtasks')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  listSubtasks(@Param('taskId') taskId: string, @Req() req: Request & { user: JwtUser }) {
    return this.subTasksService.listByTask(taskId, req.user);
  }

  @Post(':taskId/subtasks')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  createSubtask(
    @Param('taskId') taskId: string,
    @Body() payload: CreateSubTaskDto,
    @Req() req: Request & { user: JwtUser },
  ) {
    return this.subTasksService.create(taskId, payload, req.user);
  }

  @Patch(':taskId/subtasks/:subTaskId')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  updateSubtask(
    @Param('taskId') taskId: string,
    @Param('subTaskId') subTaskId: string,
    @Body() payload: UpdateSubTaskDto,
    @Req() req: Request & { user: JwtUser },
  ) {
    return this.subTasksService.update(taskId, subTaskId, payload, req.user);
  }

  @Delete(':taskId/subtasks/:subTaskId')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  removeSubtask(@Param('taskId') taskId: string, @Param('subTaskId') subTaskId: string, @Req() req: Request & { user: JwtUser }) {
    return this.subTasksService.remove(taskId, subTaskId, req.user);
  }

  @Get(':id')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  findOne(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.service.findOne(id, req.user);
  }

  @Patch(':id')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  update(@Param('id') id: string, @Body() payload: UpdateTaskDto, @Req() req: Request & { user: JwtUser }) {
    return this.service.update(id, payload, req.user);
  }

  @Patch(':id/assign')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  assign(@Param('id') id: string, @Body() payload: AssignTaskDto, @Req() req: Request & { user: JwtUser }) {
    return this.service.assign(id, payload, req.user);
  }

  @Delete(':id')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  remove(@Param('id') id: string, @Req() req: Request & { user: JwtUser }) {
    return this.service.remove(id, req.user);
  }
}
