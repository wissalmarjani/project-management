import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { JwtUser } from 'src/common/types/jwt-user';
import { AutomationEngineService } from '../automation/automation-engine.service';
import { AuditLogService } from '../audit/audit-log.service';
import { ProjectAccessService } from '../projects/project-access.service';
import { WorkflowService } from '../workflow/workflow.service';
import { AssignTaskDto } from './dto/assign-task.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskEntity } from './entities/task.entity';

const TRACKED_FIELDS = [
  'status',
  'workflowStateKey',
  'plannedStartDate',
  'plannedEndDate',
  'assigneeId',
  'priority',
  'title',
] as const;

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(TaskEntity)
    private readonly repository: Repository<TaskEntity>,
    private readonly access: ProjectAccessService,
    private readonly workflow: WorkflowService,
    private readonly audit: AuditLogService,
    private readonly automation: AutomationEngineService,
  ) {}

  private computePlanningGap(input: {
    plannedEndDate: string;
    actualEndDate: string | null;
  }): number {
    if (!input.actualEndDate) return 0;
    const planned = new Date(input.plannedEndDate).getTime();
    const actual = new Date(input.actualEndDate).getTime();
    return Math.ceil((actual - planned) / (1000 * 60 * 60 * 24));
  }

  private snapshotTask(t: TaskEntity): Record<string, unknown> {
    const o: Record<string, unknown> = {};
    for (const k of TRACKED_FIELDS) {
      o[k] = (t as unknown as Record<string, unknown>)[k];
    }
    return o;
  }

  async create(payload: CreateTaskDto, user: JwtUser): Promise<TaskEntity> {
    await this.access.assertCanAccessProject(user, payload.projectId);
    await this.workflow.ensureDefaultWorkflow(payload.projectId);

    const item = this.repository.create({
      ...payload,
      storyId: payload.storyId ?? null,
      assigneeId: payload.assigneeId ?? null,
      dependsOnTaskId: payload.dependsOnTaskId ?? null,
      actualStartDate: payload.actualStartDate ?? null,
      actualEndDate: payload.actualEndDate ?? null,
      workflowStateKey: 'Todo',
      planningGapDays: this.computePlanningGap({
        plannedEndDate: payload.plannedEndDate,
        actualEndDate: payload.actualEndDate ?? null,
      }),
    });
    const saved = await this.repository.save(item);

    await this.audit.log({
      projectId: saved.projectId,
      entityType: 'Task',
      entityId: saved.id,
      action: 'CREATE',
      summary: `Tâche créée : « ${saved.title} »`,
      payload: { fields: this.snapshotTask(saved) },
      actorUserId: user.id,
    });

    return saved;
  }

  async findAll(projectId: string | undefined, user: JwtUser): Promise<TaskEntity[]> {
    if (projectId) {
      await this.access.assertCanAccessProject(user, projectId);
      return this.repository.find({
        where: { projectId },
        order: { createdAt: 'DESC' },
      });
    }
    const allowed = await this.access.filterProjectIdsForUser(user);
    if (allowed === null) {
      return this.repository.find({ order: { createdAt: 'DESC' } });
    }
    if (allowed.length === 0) return [];
    return this.repository.find({
      where: { projectId: In(allowed) },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, user: JwtUser): Promise<TaskEntity> {
    const task = await this.repository.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');
    await this.access.assertCanAccessProject(user, task.projectId);
    return task;
  }

  async update(id: string, payload: UpdateTaskDto, user: JwtUser): Promise<TaskEntity> {
    const task = await this.findOne(id, user);
    const before = this.snapshotTask(task);

    if (payload.projectId && payload.projectId !== task.projectId) {
      await this.access.assertCanAccessProject(user, payload.projectId);
    }
    Object.assign(task, payload);
    task.planningGapDays = this.computePlanningGap({
      plannedEndDate: task.plannedEndDate,
      actualEndDate: task.actualEndDate,
    });
    const saved = await this.repository.save(task);
    const after = this.snapshotTask(saved);

    const changes: Record<string, { from: unknown; to: unknown }> = {};
    for (const k of TRACKED_FIELDS) {
      if (before[k] !== after[k]) {
        changes[k] = { from: before[k], to: after[k] };
      }
    }

    if (Object.keys(changes).length > 0) {
      const summary =
        Object.keys(changes)
          .map((k) => `${k}: ${JSON.stringify(changes[k].from)} → ${JSON.stringify(changes[k].to)}`)
          .join('; ')
          .slice(0, 480) || 'Mise à jour';
      await this.audit.log({
        projectId: saved.projectId,
        entityType: 'Task',
        entityId: saved.id,
        action: 'UPDATE',
        summary,
        payload: { changes },
        actorUserId: user.id,
      });
    }

    await this.automation.dispatchTaskEvent(saved, 'update', {});

    return saved;
  }

  async assign(id: string, payload: AssignTaskDto, user: JwtUser): Promise<TaskEntity> {
    return this.update(id, { assigneeId: payload.assigneeId } as UpdateTaskDto, user);
  }

  async remove(id: string, user: JwtUser): Promise<void> {
    const task = await this.findOne(id, user);
    await this.repository.delete(id);
    await this.audit.log({
      projectId: task.projectId,
      entityType: 'Task',
      entityId: id,
      action: 'DELETE',
      summary: `Tâche supprimée : « ${task.title} »`,
      payload: {},
      actorUserId: user.id,
    });
  }
}
