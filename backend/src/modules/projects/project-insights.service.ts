import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { TaskStatus } from 'src/common/enums/task-status.enum';
import type { JwtUser } from 'src/common/types/jwt-user';
import { AuditLogService } from '../audit/audit-log.service';
import { TaskEntity } from '../tasks/entities/task.entity';
import { WorkloadEntity } from '../workload/entities/workload.entity';
import { ProjectAccessService } from './project-access.service';
import { ProjectEntity } from './entities/project.entity';

export type ProjectHealthBand = 'Healthy' | 'AtRisk' | 'Critical';

export type ProjectHealthDto = {
  score: number;
  band: ProjectHealthBand;
  factors: {
    progressPercent: number;
    delayPenalty: number;
    budgetConsumptionPercent: number;
    workloadPressure: number;
  };
  label: string;
};

@Injectable()
export class ProjectInsightsService {
  constructor(
    @InjectRepository(ProjectEntity)
    private readonly projectsRepo: Repository<ProjectEntity>,
    @InjectRepository(TaskEntity)
    private readonly tasksRepo: Repository<TaskEntity>,
    @InjectRepository(WorkloadEntity)
    private readonly workloadRepo: Repository<WorkloadEntity>,
    private readonly access: ProjectAccessService,
    private readonly audit: AuditLogService,
  ) {}

  async getProjectHealth(projectId: string, user: JwtUser): Promise<ProjectHealthDto> {
    await this.access.assertCanAccessProject(user, projectId);
    const project = await this.projectsRepo.findOne({ where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');

    const tasks = await this.tasksRepo.find({ where: { projectId } });
    const total = tasks.length || 1;
    const done = tasks.filter((t) => t.status === TaskStatus.Done || t.workflowStateKey === 'Done').length;
    const progressPercent = Math.round((done / total) * 100);

    const delayPenalty = Math.min(
      100,
      tasks.reduce((s, t) => s + Math.max(0, t.planningGapDays), 0) * 3,
    );

    const budgetConsumptionPercent =
      project.budgetPlanned > 0 ? Math.round((project.budgetConsumed / project.budgetPlanned) * 100) : 0;

    const assignees = [...new Set(tasks.map((t) => t.assigneeId).filter(Boolean))] as string[];
    let workloadPressure = 0;
    if (assignees.length) {
      const loads = await this.workloadRepo.find({ where: { userId: In(assignees) } });
      workloadPressure = Math.round(
        loads.reduce((acc, w) => {
          const ratio = w.capacityHours > 0 ? w.allocatedHours / w.capacityHours : 0;
          return acc + ratio;
        }, 0) / Math.max(1, loads.length) * 50,
      );
    }

    const rawScore =
      progressPercent * 0.35 +
      (100 - Math.min(delayPenalty, 80)) * 0.25 +
      (100 - Math.min(budgetConsumptionPercent, 90)) * 0.25 +
      (50 - Math.min(workloadPressure, 50)) * 0.15;

    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    let band: ProjectHealthBand = 'Healthy';
    let label = 'Projet sous contrôle.';
    if (score < 45) {
      band = 'Critical';
      label = 'Critique : budget, délais ou charge nécessitent une action urgente.';
    } else if (score < 72) {
      band = 'AtRisk';
      label = 'À surveiller : un ou plusieurs indicateurs sont hors cible.';
    }

    return {
      score,
      band,
      label,
      factors: {
        progressPercent,
        delayPenalty,
        budgetConsumptionPercent,
        workloadPressure,
      },
    };
  }

  async getWorkloadInsights(projectId: string, user: JwtUser) {
    await this.access.assertCanAccessProject(user, projectId);
    const tasks = await this.tasksRepo.find({ where: { projectId } });
    const warnings: { taskId: string; title: string; reason: string }[] = [];
    const suggestions: { taskId: string; title: string; suggestion: string }[] = [];

    for (const t of tasks) {
      if (t.assigneeId) {
        const w = await this.workloadRepo.findOne({ where: { userId: t.assigneeId } });
        if (w && w.capacityHours > 0 && w.allocatedHours / w.capacityHours > 1.08) {
          warnings.push({
            taskId: t.id,
            title: t.title,
            reason: `Assigné proche de la surcharge (${Math.round((w.allocatedHours / w.capacityHours) * 100)}% capacité).`,
          });
          suggestions.push({
            taskId: t.id,
            title: t.title,
            suggestion: 'Décaler le planning d’une semaine ou répartir la charge.',
          });
        }
      }
      if ((t.planningGapDays ?? 0) >= 3) {
        warnings.push({
          taskId: t.id,
          title: t.title,
          reason: `Retard planning ≥ ${t.planningGapDays} j.`,
        });
      }
    }

    return { projectId, overloadWarnings: warnings, schedulingSuggestions: suggestions };
  }

  /** Simulation « que se passe-t-il si j’ajoute N heures de charge pour cet assigné ». */
  async simulateExtraLoadForAssignee(projectId: string, assigneeId: string, extraHours: number, user: JwtUser) {
    await this.access.assertCanAccessProject(user, projectId);
    const w = await this.workloadRepo.findOne({ where: { userId: assigneeId } });
    if (!w) {
      return { assigneeId, projectedRatio: null, message: 'Pas de ligne charge pour cet utilisateur.' };
    }
    const nextAlloc = w.allocatedHours + extraHours;
    const projectedRatio = w.capacityHours > 0 ? nextAlloc / w.capacityHours : null;
    return {
      assigneeId,
      currentAllocated: w.allocatedHours,
      capacityHours: w.capacityHours,
      extraHours,
      projectedAllocated: nextAlloc,
      projectedRatio,
      wouldOverload: projectedRatio !== null && projectedRatio > 1.05,
    };
  }

  /** Enregistre la baseline Gantt (snapshot des dates planifiées courantes). */
  async snapshotBaseline(projectId: string, user: JwtUser): Promise<{ updated: number }> {
    await this.access.assertCanAccessProject(user, projectId);
    const tasks = await this.tasksRepo.find({ where: { projectId } });
    let n = 0;
    for (const t of tasks) {
      if (!t.baselinePlannedStartDate) {
        t.baselinePlannedStartDate = t.plannedStartDate;
        t.baselinePlannedEndDate = t.plannedEndDate;
        n++;
      }
    }
    if (n) await this.tasksRepo.save(tasks);
    return { updated: n };
  }

  async getAuditLog(projectId: string, user: JwtUser, limit = 100) {
    await this.access.assertCanAccessProject(user, projectId);
    return this.audit.listForProject(projectId, limit);
  }
}
