import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from 'src/common/enums/role.enum';
import { TaskStatus } from 'src/common/enums/task-status.enum';
import type { JwtUser } from 'src/common/types/jwt-user';
import { ProjectAccessService } from '../projects/project-access.service';
import { TaskEntity } from '../tasks/entities/task.entity';
import { TimesheetEntity } from '../timesheets/entities/timesheet.entity';
import { WorkflowDefinitionEntity } from './entities/workflow-definition.entity';
import { WorkflowStateEntity } from './entities/workflow-state.entity';
import { WorkflowTransitionEntity } from './entities/workflow-transition.entity';

/** Rôles considérés comme « validation » workflow (soutenance : contrôle métier). */
const VALIDATION_ROLES: Role[] = [Role.Admin, Role.Manager, Role.ChefProjet];

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

@Injectable()
export class WorkflowService {
  constructor(
    @InjectRepository(WorkflowDefinitionEntity)
    private readonly defRepo: Repository<WorkflowDefinitionEntity>,
    @InjectRepository(WorkflowStateEntity)
    private readonly stateRepo: Repository<WorkflowStateEntity>,
    @InjectRepository(WorkflowTransitionEntity)
    private readonly transRepo: Repository<WorkflowTransitionEntity>,
    @InjectRepository(TaskEntity)
    private readonly taskRepo: Repository<TaskEntity>,
    @InjectRepository(TimesheetEntity)
    private readonly timesheetRepo: Repository<TimesheetEntity>,
    private readonly access: ProjectAccessService,
  ) {}

  /** Clé d’état effective : workflow ou dérivée du statut legacy. */
  getEffectiveStateKey(task: TaskEntity): string {
    if (task.workflowStateKey) return task.workflowStateKey;
    const map: Record<TaskStatus, string> = {
      [TaskStatus.Todo]: 'Todo',
      [TaskStatus.InProgress]: 'InProgress',
      [TaskStatus.Blocked]: 'InProgress',
      [TaskStatus.Done]: 'Done',
    };
    return map[task.status] ?? 'Todo';
  }

  syncLegacyStatusFromWorkflowKey(stateKey: string, category?: string): TaskStatus {
    const cat = category?.toLowerCase();
    if (cat === 'done' || stateKey === 'Done') return TaskStatus.Done;
    if (stateKey === 'Backlog' || stateKey === 'Todo') return TaskStatus.Todo;
    return TaskStatus.InProgress;
  }

  async ensureDefaultWorkflow(projectId: string): Promise<WorkflowDefinitionEntity> {
    const existing = await this.defRepo.findOne({
      where: { projectId },
      relations: ['states', 'transitions'],
    });
    if (existing?.states?.length) return existing;

    const def = await this.defRepo.save(this.defRepo.create({ projectId, name: 'Standard (type Jira)' }));

    const states: Partial<WorkflowStateEntity>[] = [
      { definitionId: def.id, key: 'Backlog', label: 'Backlog', sortOrder: 0, category: 'backlog' },
      { definitionId: def.id, key: 'Todo', label: 'To Do', sortOrder: 1, category: 'indeterminate' },
      { definitionId: def.id, key: 'InProgress', label: 'In Progress', sortOrder: 2, category: 'indeterminate' },
      { definitionId: def.id, key: 'CodeReview', label: 'Code Review', sortOrder: 3, category: 'indeterminate' },
      { definitionId: def.id, key: 'Done', label: 'Done', sortOrder: 4, category: 'done' },
    ];
    await this.stateRepo.save(states.map((s) => this.stateRepo.create(s)));

    const transitions: Partial<WorkflowTransitionEntity>[] = [
      {
        definitionId: def.id,
        fromStateKey: 'Backlog',
        toStateKey: 'Todo',
        name: 'Prêt à prendre',
        allowedRolesJson: JSON.stringify([]),
        requiredFieldsJson: JSON.stringify([]),
        requiresManagerValidation: false,
      },
      {
        definitionId: def.id,
        fromStateKey: 'Todo',
        toStateKey: 'InProgress',
        name: 'Démarrer',
        allowedRolesJson: JSON.stringify([]),
        requiredFieldsJson: JSON.stringify([]),
        requiresManagerValidation: false,
      },
      {
        definitionId: def.id,
        fromStateKey: 'InProgress',
        toStateKey: 'CodeReview',
        name: 'Soumettre revue',
        allowedRolesJson: JSON.stringify([]),
        requiredFieldsJson: JSON.stringify([]),
        requiresManagerValidation: false,
      },
      {
        definitionId: def.id,
        fromStateKey: 'CodeReview',
        toStateKey: 'Done',
        name: 'Terminer (validation)',
        allowedRolesJson: JSON.stringify([Role.Admin, Role.Manager, Role.ChefProjet]),
        requiredFieldsJson: JSON.stringify(['actualEndDate']),
        requiresManagerValidation: true,
      },
      {
        definitionId: def.id,
        fromStateKey: 'InProgress',
        toStateKey: 'Backlog',
        name: 'Repasser en backlog',
        allowedRolesJson: JSON.stringify([Role.Admin, Role.Manager, Role.ChefProjet]),
        requiredFieldsJson: JSON.stringify([]),
        requiresManagerValidation: false,
      },
    ];
    await this.transRepo.save(transitions.map((t) => this.transRepo.create(t)));

    return (await this.defRepo.findOne({
      where: { id: def.id },
      relations: ['states', 'transitions'],
    })) as WorkflowDefinitionEntity;
  }

  async getDefinitionForProject(projectId: string, user: JwtUser) {
    await this.access.assertCanAccessProject(user, projectId);
    const def = await this.ensureDefaultWorkflow(projectId);
    const states = await this.stateRepo.find({
      where: { definitionId: def.id },
      order: { sortOrder: 'ASC' },
    });
    const transitions = await this.transRepo.find({ where: { definitionId: def.id } });
    return {
      definitionId: def.id,
      projectId,
      name: def.name,
      states: states.map((s) => ({
        key: s.key,
        label: s.label,
        sortOrder: s.sortOrder,
        category: s.category,
      })),
      transitions: transitions.map((t) => ({
        id: t.id,
        fromStateKey: t.fromStateKey,
        toStateKey: t.toStateKey,
        name: t.name,
        allowedRoles: parseJson<string[]>(t.allowedRolesJson, []),
        requiredFields: parseJson<string[]>(t.requiredFieldsJson, []),
        requiresManagerValidation: t.requiresManagerValidation,
      })),
    };
  }

  private async validateRequiredFields(task: TaskEntity, fields: string[]): Promise<void> {
    for (const f of fields) {
      if (f === 'actualEndDate') {
        if (!task.actualEndDate) {
          throw new BadRequestException(
            'Transition impossible : la date de fin réelle (actualEndDate) est obligatoire.',
          );
        }
      }
      if (f === 'description') {
        if (!task.description || task.description.trim().length < 10) {
          throw new BadRequestException(
            'Transition impossible : description trop courte (minimum 10 caractères).',
          );
        }
      }
      if (f === 'timesheetHours') {
        if (!task.assigneeId) {
          throw new BadRequestException('Transition impossible : aucun assigné pour valider les heures.');
        }
        const rows = await this.timesheetRepo.find({
          where: { userId: task.assigneeId, projectId: task.projectId },
        });
        const hours = rows.reduce((s, r) => s + r.hours, 0);
        if (hours <= 0) {
          throw new BadRequestException(
            'Transition impossible : des heures doivent être saisies sur la feuille de temps pour ce projet.',
          );
        }
      }
    }
  }

  async applyTransition(taskId: string, toStateKey: string, user: JwtUser, comment?: string): Promise<TaskEntity> {
    const task = await this.taskRepo.findOne({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.access.assertCanAccessProject(user, task.projectId);

    const def = await this.ensureDefaultWorkflow(task.projectId);
    const fromKey = this.getEffectiveStateKey(task);

    const transition = await this.transRepo.findOne({
      where: { definitionId: def.id, fromStateKey: fromKey, toStateKey },
    });
    if (!transition) {
      throw new BadRequestException(`Aucune transition "${fromKey}" → "${toStateKey}" dans ce workflow.`);
    }

    const allowed = parseJson<Role[]>(transition.allowedRolesJson, []);
    if (allowed.length > 0 && !allowed.includes(user.role)) {
      throw new ForbiddenException('Votre rôle ne permet pas cette transition.');
    }

    if (transition.requiresManagerValidation && !VALIDATION_ROLES.includes(user.role)) {
      throw new ForbiddenException('Cette transition nécessite une validation cadre / administrateur.');
    }

    const required = parseJson<string[]>(transition.requiredFieldsJson, []);
    await this.validateRequiredFields(task, required);

    const toState = await this.stateRepo.findOne({
      where: { definitionId: def.id, key: toStateKey },
    });
    if (!toState) throw new BadRequestException('État cible inconnu.');

    task.workflowStateKey = toStateKey;
    task.status = this.syncLegacyStatusFromWorkflowKey(toStateKey, toState.category);

    await this.taskRepo.save(task);
    const reloaded = await this.taskRepo.findOne({ where: { id: task.id } });
    return reloaded as TaskEntity;
  }

}
