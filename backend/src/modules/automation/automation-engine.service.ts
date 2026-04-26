import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AutomationTrigger } from 'src/common/enums/automation-trigger.enum';
import { Role } from 'src/common/enums/role.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { TaskEntity } from '../tasks/entities/task.entity';
import { UserEntity } from '../users/entities/user.entity';
import { AutomationRuleEntity } from './entities/automation-rule.entity';

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

@Injectable()
export class AutomationEngineService {
  private readonly log = new Logger(AutomationEngineService.name);

  constructor(
    @InjectRepository(AutomationRuleEntity)
    private readonly rulesRepo: Repository<AutomationRuleEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
    private readonly notifications: NotificationsService,
  ) {}

  /** Règles système pour un projet (si absentes). */
  async ensureSeedRules(projectId: string): Promise<void> {
    const count = await this.rulesRepo.count({ where: { projectId } });
    if (count > 0) return;

    await this.rulesRepo.save([
      this.rulesRepo.create({
        projectId,
        name: 'Notifier managers quand tâche terminée',
        trigger: AutomationTrigger.TaskMarkedDone,
        conditionsJson: JSON.stringify({}),
        actionsJson: JSON.stringify({ notifyRoles: [Role.Manager], message: 'Une tâche est passée à Done.' }),
        enabled: true,
        priority: 10,
      }),
      this.rulesRepo.create({
        projectId,
        name: 'Alerte retard planning > 3 jours',
        trigger: AutomationTrigger.TaskPlanningDelayExceeded,
        conditionsJson: JSON.stringify({ minDays: 3 }),
        actionsJson: JSON.stringify({ notifyAssignee: true, message: 'Retard planning détecté.' }),
        enabled: true,
        priority: 5,
      }),
    ]);
  }

  /** Événement métier après transition workflow / mise à jour tâche. */
  async dispatchTaskEvent(
    task: TaskEntity,
    kind: 'transition' | 'update',
    extras: { fromStateKey?: string; toStateKey?: string },
  ): Promise<void> {
    await this.ensureSeedRules(task.projectId);

    const rules = await this.rulesRepo.find({
      where: { projectId: task.projectId },
      order: { priority: 'DESC' },
    });

    for (const rule of rules) {
      if (!rule.enabled) continue;
      const conditions = parseJson<Record<string, unknown>>(rule.conditionsJson, {});
      const actions = parseJson<Record<string, unknown>>(rule.actionsJson, {});

      try {
        if (rule.trigger === AutomationTrigger.TaskMarkedDone) {
          if (kind !== 'transition' || extras.toStateKey !== 'Done') continue;
          await this.runActions(actions, task, Role.Manager);
          continue;
        }

        if (rule.trigger === AutomationTrigger.TaskPlanningDelayExceeded) {
          const minDays = Number(conditions.minDays ?? 3);
          if (kind !== 'update' || (task.planningGapDays ?? 0) < minDays) continue;
          await this.runAssigneeAlert(actions, task);
          continue;
        }

        if (rule.trigger === AutomationTrigger.TaskTransitionTo && conditions.toStateKey) {
          if (extras.toStateKey !== conditions.toStateKey) continue;
          await this.runActions(actions, task, Role.Manager);
        }
      } catch (e) {
        this.log.warn(`Rule ${rule.id} failed: ${e}`);
      }
    }
  }

  private async runActions(actions: Record<string, unknown>, task: TaskEntity, fallbackRole: Role) {
    const notifyRoles = actions.notifyRoles as Role[] | undefined;
    const message =
      (actions.message as string) ||
      `Tâche "${task.title}" (${task.id.slice(0, 8)}…)`;

    if (notifyRoles?.length) {
      const users = await this.usersRepo.find({ where: { role: In(notifyRoles) } });
      for (const u of users) {
        await this.notifications.create({
          userId: u.id,
          title: 'Automatisation projet',
          message,
        });
      }
    }
  }

  private async runAssigneeAlert(actions: Record<string, unknown>, task: TaskEntity) {
    const message =
      (actions.message as string) ||
      `Retard sur la tâche "${task.title}" (${task.planningGapDays} j.).`;
    if (task.assigneeId) {
      await this.notifications.create({
        userId: task.assigneeId,
        title: 'Alerte planning',
        message,
      });
    }
  }

  /** Évaluation batch (dashboard / cron manuel) — alertes retard. */
  async evaluateDelaysForProject(projectId: string): Promise<void> {
    await this.ensureSeedRules(projectId);
    // À brancher sur une requête tâches si besoin ; les règles utilisent aussi l’événement à la mise à jour.
  }
}
