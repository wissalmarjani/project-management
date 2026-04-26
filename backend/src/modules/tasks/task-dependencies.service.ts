import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { JwtUser } from 'src/common/types/jwt-user';
import { TaskDependencyRelation } from 'src/common/enums/task-dependency-relation.enum';
import { ProjectAccessService } from '../projects/project-access.service';
import { CreateTaskDependencyDto } from './dto/create-task-dependency.dto';
import { TaskDependencyEntity } from './entities/task-dependency.entity';
import { TaskEntity } from './entities/task.entity';
import {
  computeCriticalPathAnalysis,
  hasCycle,
  mergeLegacyDependencyEdges,
  type TaskEdge,
} from './lib/task-graph.util';

@Injectable()
export class TaskDependenciesService {
  constructor(
    @InjectRepository(TaskDependencyEntity)
    private readonly depRepo: Repository<TaskDependencyEntity>,
    @InjectRepository(TaskEntity)
    private readonly taskRepo: Repository<TaskEntity>,
    private readonly access: ProjectAccessService,
  ) {}

  private async loadProjectTasks(projectId: string): Promise<TaskEntity[]> {
    return this.taskRepo.find({ where: { projectId } });
  }

  private async assertProjectTasks(projectId: string, ...taskIds: string[]): Promise<void> {
    const unique = [...new Set(taskIds)];
    const found = await this.taskRepo.find({ where: { projectId, id: In(unique) } });
    if (found.length !== unique.length) {
      throw new BadRequestException('Predecessor and successor must exist and belong to the project');
    }
  }

  private toEdges(rows: TaskDependencyEntity[]): TaskEdge[] {
    return rows.map((r) => ({
      predecessorId: r.predecessorTaskId,
      successorId: r.successorTaskId,
      dependencyId: r.id,
    }));
  }

  async create(payload: CreateTaskDependencyDto, user: JwtUser): Promise<TaskDependencyEntity> {
    const { projectId, predecessorTaskId, successorTaskId } = payload;
    await this.access.assertCanAccessProject(user, projectId);
    if (predecessorTaskId === successorTaskId) {
      throw new BadRequestException('A task cannot depend on itself');
    }
    await this.assertProjectTasks(projectId, predecessorTaskId, successorTaskId);

    const tasks = await this.loadProjectTasks(projectId);
    const taskIds = tasks.map((t) => t.id);
    const existingRows = await this.depRepo.find({ where: { projectId } });
    const merged = mergeLegacyDependencyEdges(
      tasks.map((t) => ({ id: t.id, dependsOnTaskId: t.dependsOnTaskId })),
      this.toEdges(existingRows),
    );
    const withNew: TaskEdge[] = [
      ...merged,
      { predecessorId: predecessorTaskId, successorId: successorTaskId },
    ];
    if (hasCycle(taskIds, withNew)) {
      throw new BadRequestException('This dependency would create a cycle in the task graph');
    }

    const duplicate = await this.depRepo.findOne({
      where: { predecessorTaskId, successorTaskId },
    });
    if (duplicate) {
      throw new BadRequestException('This dependency already exists');
    }

    const row = this.depRepo.create({
      projectId,
      predecessorTaskId,
      successorTaskId,
      relation: payload.relation ?? TaskDependencyRelation.FinishToStart,
    });
    return this.depRepo.save(row);
  }

  async remove(dependencyId: string, user: JwtUser): Promise<void> {
    const row = await this.depRepo.findOne({ where: { id: dependencyId } });
    if (!row) throw new NotFoundException('Dependency not found');
    await this.access.assertCanAccessProject(user, row.projectId);
    await this.depRepo.delete({ id: dependencyId });
  }

  async getGraph(projectId: string, user: JwtUser) {
    await this.access.assertCanAccessProject(user, projectId);
    const projectTasks = await this.loadProjectTasks(projectId);
    if (!projectTasks.length) {
      return {
        projectId,
        tasks: [],
        edges: [],
      };
    }
    const rows = await this.depRepo.find({ where: { projectId } });
    const merged = mergeLegacyDependencyEdges(
      projectTasks.map((t) => ({ id: t.id, dependsOnTaskId: t.dependsOnTaskId })),
      this.toEdges(rows),
    );
    const titleById = new Map(projectTasks.map((t) => [t.id, t.title]));
    const rowByPair = new Map(rows.map((r) => [`${r.predecessorTaskId}->${r.successorTaskId}`, r]));
    const edges = merged.map((e) => {
      const row = rowByPair.get(`${e.predecessorId}->${e.successorId}`);
      return {
      predecessorTaskId: e.predecessorId,
      successorTaskId: e.successorId,
      dependencyId: e.dependencyId ?? null,
      relation: row?.relation ?? TaskDependencyRelation.FinishToStart,
      edgeSource: row ? 'dependency_table' as const : 'task_dependsOnTaskId' as const,
      /** Sémantique « blocks » : le prédécesseur retarde le début du successeur (FS). */
      predecessorBlocksSuccessor: true,
      /** Sémantique « blocked by » : vue inverse. */
      successorBlockedByPredecessor: true,
      predecessorTitle: titleById.get(e.predecessorId) ?? e.predecessorId,
      successorTitle: titleById.get(e.successorId) ?? e.successorId,
    };
    });
    return {
      projectId,
      tasks: projectTasks.map((t) => ({
        id: t.id,
        title: t.title,
        storyId: t.storyId,
        plannedStartDate: t.plannedStartDate,
        plannedEndDate: t.plannedEndDate,
      })),
      edges,
    };
  }

  async getCriticalPath(projectId: string, user: JwtUser) {
    await this.access.assertCanAccessProject(user, projectId);
    const projectTasks = await this.loadProjectTasks(projectId);
    if (!projectTasks.length) {
      return {
        projectId,
        longestDurationDays: 0,
        criticalPathTaskIds: [] as string[],
        rows: [],
        hasCycle: false,
      };
    }
    const rows = await this.depRepo.find({ where: { projectId } });
    const merged = mergeLegacyDependencyEdges(
      projectTasks.map((t) => ({ id: t.id, dependsOnTaskId: t.dependsOnTaskId })),
      this.toEdges(rows),
    );
    const analysis = computeCriticalPathAnalysis(
      projectTasks.map((t) => ({
        id: t.id,
        title: t.title,
        plannedStartDate: t.plannedStartDate,
        plannedEndDate: t.plannedEndDate,
      })),
      merged,
    );
    if (analysis.hasCycle) {
      throw new BadRequestException(
        'The project task dependency graph contains a cycle; critical path cannot be computed',
      );
    }
    return {
      projectId,
      longestDurationDays: analysis.longestDurationDays,
      criticalPathTaskIds: analysis.criticalPathTaskIds,
      rows: analysis.rows,
      hasCycle: false,
    };
  }
}
