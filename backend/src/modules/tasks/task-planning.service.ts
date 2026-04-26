import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { JwtUser } from 'src/common/types/jwt-user';
import { ProjectAccessService } from '../projects/project-access.service';
import { TaskDependencyEntity } from './entities/task-dependency.entity';
import { TaskEntity } from './entities/task.entity';
import { mergeLegacyDependencyEdges } from './lib/task-graph.util';

function addDays(isoDate: string, delta: number): string {
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

@Injectable()
export class TaskPlanningService {
  constructor(
    @InjectRepository(TaskEntity)
    private readonly taskRepo: Repository<TaskEntity>,
    @InjectRepository(TaskDependencyEntity)
    private readonly depRepo: Repository<TaskDependencyEntity>,
    private readonly access: ProjectAccessService,
  ) {}

  /** Déplace une tâche de N jours ; en cascade, même décalage pour tous les successeurs du graphe (FS). */
  async shiftTaskDates(
    taskId: string,
    deltaDays: number,
    user: JwtUser,
    cascade: boolean,
  ): Promise<{ updated: { id: string; plannedStartDate: string; plannedEndDate: string }[] }> {
    const root = await this.taskRepo.findOne({ where: { id: taskId } });
    if (!root) throw new NotFoundException('Task not found');
    await this.access.assertCanAccessProject(user, root.projectId);

    const projectId = root.projectId;
    const tasks = await this.taskRepo.find({ where: { projectId } });
    const deps = await this.depRepo.find({ where: { projectId } });
    const edges = mergeLegacyDependencyEdges(
      tasks.map((t) => ({ id: t.id, dependsOnTaskId: t.dependsOnTaskId })),
      deps.map((d) => ({
        predecessorId: d.predecessorTaskId,
        successorId: d.successorTaskId,
        dependencyId: d.id,
      })),
    );

    const affected = new Set<string>();
    affected.add(taskId);
    if (cascade) {
      const stack = [taskId];
      while (stack.length) {
        const id = stack.pop()!;
        for (const e of edges) {
          if (e.predecessorId === id && !affected.has(e.successorId)) {
            affected.add(e.successorId);
            stack.push(e.successorId);
          }
        }
      }
    }

    const byId = new Map(tasks.map((t) => [t.id, t]));
    const updated: TaskEntity[] = [];
    for (const id of affected) {
      const t = byId.get(id);
      if (!t) continue;
      t.plannedStartDate = addDays(t.plannedStartDate, deltaDays);
      t.plannedEndDate = addDays(t.plannedEndDate, deltaDays);
      updated.push(await this.taskRepo.save(t));
    }

    return {
      updated: updated.map((t) => ({
        id: t.id,
        plannedStartDate: t.plannedStartDate,
        plannedEndDate: t.plannedEndDate,
      })),
    };
  }

}
