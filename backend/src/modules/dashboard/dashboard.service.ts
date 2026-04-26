import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { JwtUser } from 'src/common/types/jwt-user';
import { ProjectAccessService } from 'src/modules/projects/project-access.service';
import { ProjectEntity } from 'src/modules/projects/entities/project.entity';
import { TaskEntity } from 'src/modules/tasks/entities/task.entity';
import { WorkloadEntity } from 'src/modules/workload/entities/workload.entity';
import { TimesheetEntity } from 'src/modules/timesheets/entities/timesheet.entity';
import { UserEntity } from 'src/modules/users/entities/user.entity';
import { TaskStatus } from 'src/common/enums/task-status.enum';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(ProjectEntity)
    private readonly projectsRepo: Repository<ProjectEntity>,
    @InjectRepository(TaskEntity)
    private readonly tasksRepo: Repository<TaskEntity>,
    @InjectRepository(WorkloadEntity)
    private readonly workloadRepo: Repository<WorkloadEntity>,
    @InjectRepository(TimesheetEntity)
    private readonly timesheetsRepo: Repository<TimesheetEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
    private readonly access: ProjectAccessService,
  ) {}

  async getOverview(user: JwtUser) {
    const allowedIds = await this.access.filterProjectIdsForUser(user);

    let projects =
      allowedIds === null
        ? await this.projectsRepo.find()
        : allowedIds.length
          ? await this.projectsRepo.find({ where: { id: In(allowedIds) } })
          : [];

    let tasks = await this.tasksRepo.find();
    if (allowedIds !== null) {
      const pidSet = new Set(projects.map((p) => p.id));
      tasks = tasks.filter((t) => pidSet.has(t.projectId));
    }

    let timesheets: TimesheetEntity[];
    if (allowedIds === null) {
      timesheets = await this.timesheetsRepo.find();
    } else if (allowedIds.length === 0) {
      timesheets = [];
    } else {
      timesheets = await this.timesheetsRepo.find({ where: { projectId: In(allowedIds) } });
    }

    const [workloads, users] = await Promise.all([this.workloadRepo.find(), this.usersRepo.find()]);

    const projectProgress = projects.map((project) => {
      const projectTasks = tasks.filter((task) => task.projectId === project.id);
      const done = projectTasks.filter((task) => task.status === TaskStatus.Done).length;
      const progress = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0;
      return { project: project.name, progress };
    });

    const workloadByUser = workloads.reduce<Record<string, { allocated: number; capacity: number }>>((acc, row) => {
      if (!acc[row.userId]) acc[row.userId] = { allocated: 0, capacity: 0 };
      acc[row.userId].allocated += row.allocatedHours;
      acc[row.userId].capacity += row.capacityHours;
      return acc;
    }, {});

    const userLoad = Object.entries(workloadByUser).map(([userId, load]) => {
      const user = users.find((u) => u.id === userId);
      const name = user?.fullName?.trim() || user?.email || `Utilisateur ${userId.slice(0, 8)}`;
      return {
        userId,
        name,
        loadPercent: load.capacity > 0 ? Math.round((load.allocated / load.capacity) * 100) : 0,
      };
    });

    const totalBudgetPlanned = projects.reduce((sum, p) => sum + p.budgetPlanned, 0);
    const totalBudgetConsumed = projects.reduce((sum, p) => sum + p.budgetConsumed, 0);
    const budgetConsumptionPercent = totalBudgetPlanned
      ? Math.round((totalBudgetConsumed / totalBudgetPlanned) * 100)
      : 0;

    const now = new Date();
    const burndownRaw = Array.from({ length: 7 }).map((_, idx) => {
      const day = new Date(now);
      day.setDate(now.getDate() - (6 - idx));
      const dayStr = day.toISOString().slice(0, 10);
      const remaining = tasks.filter((task) => {
        if (task.status === TaskStatus.Done && task.actualEndDate) {
          return task.actualEndDate > dayStr;
        }
        return true;
      }).length;
      return { day: dayStr.slice(5), label: day.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }), remaining };
    });
    const startRemaining = burndownRaw[0]?.remaining ?? 0;
    const burndown = burndownRaw.map((row, idx) => ({
      ...row,
      ideal: Math.max(0, Math.round(startRemaining * (1 - idx / 6))),
    }));

    const weeklyHours = timesheets.reduce((sum, row) => sum + row.hours, 0);

    return {
      kpis: {
        projectsCount: projects.length,
        tasksCount: tasks.length,
        budgetConsumptionPercent,
        weeklyHours,
      },
      projectProgress,
      userLoad,
      budget: [
        { name: 'Budget planifie', value: totalBudgetPlanned },
        { name: 'Budget consomme', value: totalBudgetConsumed },
      ],
      burndown,
    };
  }
}
