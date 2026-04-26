import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { JwtUser } from 'src/common/types/jwt-user';
import { ProjectAccessService } from '../projects/project-access.service';
import { CreateSubTaskDto } from './dto/create-sub-task.dto';
import { UpdateSubTaskDto } from './dto/update-sub-task.dto';
import { SubTaskEntity } from './entities/sub-task.entity';
import { TaskEntity } from './entities/task.entity';

@Injectable()
export class SubTasksService {
  constructor(
    @InjectRepository(SubTaskEntity)
    private readonly subTasksRepo: Repository<SubTaskEntity>,
    @InjectRepository(TaskEntity)
    private readonly tasksRepo: Repository<TaskEntity>,
    private readonly access: ProjectAccessService,
  ) {}

  private async assertTask(taskId: string, user: JwtUser): Promise<TaskEntity> {
    const task = await this.tasksRepo.findOne({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.access.assertCanAccessProject(user, task.projectId);
    return task;
  }

  async listByTask(taskId: string, user: JwtUser): Promise<SubTaskEntity[]> {
    await this.assertTask(taskId, user);
    return this.subTasksRepo.find({ where: { taskId }, order: { sortOrder: 'ASC', createdAt: 'ASC' } });
  }

  async create(taskId: string, payload: CreateSubTaskDto, user: JwtUser): Promise<SubTaskEntity> {
    await this.assertTask(taskId, user);
    const row = this.subTasksRepo.create({
      taskId,
      title: payload.title,
      description: payload.description ?? '',
      status: payload.status,
      sortOrder: payload.sortOrder ?? 0,
      assigneeId: payload.assigneeId ?? null,
      plannedStartDate: payload.plannedStartDate ?? null,
      plannedEndDate: payload.plannedEndDate ?? null,
    });
    return this.subTasksRepo.save(row);
  }

  async update(taskId: string, subTaskId: string, payload: UpdateSubTaskDto, user: JwtUser): Promise<SubTaskEntity> {
    await this.assertTask(taskId, user);
    const row = await this.subTasksRepo.findOne({ where: { id: subTaskId, taskId } });
    if (!row) throw new NotFoundException('Sub-task not found');
    Object.assign(row, payload);
    return this.subTasksRepo.save(row);
  }

  async remove(taskId: string, subTaskId: string, user: JwtUser): Promise<void> {
    await this.assertTask(taskId, user);
    const res = await this.subTasksRepo.delete({ id: subTaskId, taskId });
    if (!res.affected) throw new NotFoundException('Sub-task not found');
  }
}
