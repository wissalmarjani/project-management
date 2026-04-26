import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { JwtUser } from 'src/common/types/jwt-user';
import { TaskPriority } from 'src/common/enums/task-priority.enum';
import { TaskStatus } from 'src/common/enums/task-status.enum';
import { ProjectAccessService } from '../projects/project-access.service';
import { TaskEntity } from './entities/task.entity';

/** Recherche structurée + filtres type « query builder » léger (soutenance). */
export type TaskSearchBody = {
  projectId?: string;
  filters?: {
    status?: TaskStatus;
    priority?: TaskPriority;
    workflowStateKey?: string;
    planningGapDaysMin?: number;
    titleContains?: string;
  };
  /** Expression type SQL simplifiée : status = "In Progress" AND priority = "High" */
  query?: string;
};

@Injectable()
export class TaskSearchService {
  constructor(
    @InjectRepository(TaskEntity)
    private readonly taskRepo: Repository<TaskEntity>,
    private readonly access: ProjectAccessService,
  ) {}

  async search(body: TaskSearchBody, user: JwtUser): Promise<TaskEntity[]> {
    const qb = this.taskRepo.createQueryBuilder('t');

    if (body.projectId) {
      await this.access.assertCanAccessProject(user, body.projectId);
      qb.andWhere('t.projectId = :pid', { pid: body.projectId });
    } else {
      const allowed = await this.access.filterProjectIdsForUser(user);
      if (allowed !== null) {
        if (allowed.length === 0) return [];
        qb.andWhere('t.projectId IN (:...pids)', { pids: allowed });
      }
    }

    const f = body.filters;
    if (f?.status) qb.andWhere('t.status = :st', { st: f.status });
    if (f?.priority) qb.andWhere('t.priority = :pr', { pr: f.priority });
    if (f?.workflowStateKey) qb.andWhere('t.workflowStateKey = :wk', { wk: f.workflowStateKey });
    if (f?.planningGapDaysMin != null) qb.andWhere('t.planningGapDays >= :pg', { pg: f.planningGapDaysMin });
    if (f?.titleContains) qb.andWhere('t.title LIKE :ti', { ti: `%${f.titleContains}%` });

    if (body.query) {
      const parsed = this.parseSimpleQuery(body.query);
      if (parsed.status) qb.andWhere('t.status = :qs', { qs: parsed.status });
      if (parsed.priority) qb.andWhere('t.priority = :qp', { qp: parsed.priority });
    }

    qb.orderBy('t.plannedEndDate', 'ASC');
    return qb.getMany();
  }

  /** Parse minimal : status = "In Progress" AND priority = "High" */
  private parseSimpleQuery(q: string): { status?: TaskStatus; priority?: TaskPriority } {
    const out: { status?: TaskStatus; priority?: TaskPriority } = {};
    const statusMatch = q.match(/status\s*=\s*"([^"]+)"/i);
    if (statusMatch) {
      const v = statusMatch[1].replace(/\s+/g, '') as keyof typeof TaskStatus;
      if (v in TaskStatus) out.status = TaskStatus[v];
    }
    const priMatch = q.match(/priority\s*=\s*"([^"]+)"/i);
    if (priMatch) {
      const v = priMatch[1] as keyof typeof TaskPriority;
      if (v in TaskPriority) out.priority = TaskPriority[v];
    }
    return out;
  }
}
