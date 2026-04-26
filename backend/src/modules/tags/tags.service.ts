import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { JwtUser } from 'src/common/types/jwt-user';
import { ProjectAccessService } from '../projects/project-access.service';
import { TaskEntity } from '../tasks/entities/task.entity';
import { TagEntity } from './entities/tag.entity';
import { TaskTagEntity } from './entities/task-tag.entity';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(TagEntity)
    private readonly tagRepo: Repository<TagEntity>,
    @InjectRepository(TaskTagEntity)
    private readonly taskTagRepo: Repository<TaskTagEntity>,
    @InjectRepository(TaskEntity)
    private readonly taskRepo: Repository<TaskEntity>,
    private readonly access: ProjectAccessService,
  ) {}

  async listProjectTags(projectId: string, user: JwtUser) {
    await this.access.assertCanAccessProject(user, projectId);
    return this.tagRepo.find({ where: { projectId }, order: { name: 'ASC' } });
  }

  async createTag(projectId: string, name: string, color: string | undefined, user: JwtUser) {
    await this.access.assertCanAccessProject(user, projectId);
    const existing = await this.tagRepo.findOne({ where: { projectId, name: name.trim() } });
    if (existing) return existing;
    return this.tagRepo.save(
      this.tagRepo.create({ projectId, name: name.trim(), color: color ?? '#6366f1' }),
    );
  }

  async addTagToTask(taskId: string, tagId: string, user: JwtUser) {
    const task = await this.taskRepo.findOne({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.access.assertCanAccessProject(user, task.projectId);
    const tag = await this.tagRepo.findOne({ where: { id: tagId, projectId: task.projectId } });
    if (!tag) throw new BadRequestException('Tag invalide pour ce projet');
    const row = this.taskTagRepo.create({ taskId, tagId });
    try {
      await this.taskTagRepo.save(row);
    } catch {
      /* déjà lié */
    }
    return { taskId, tagId };
  }

  async removeTagFromTask(taskId: string, tagId: string, user: JwtUser) {
    const task = await this.taskRepo.findOne({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.access.assertCanAccessProject(user, task.projectId);
    await this.taskTagRepo.delete({ taskId, tagId });
  }

  async getTaskTagIds(taskId: string, user: JwtUser): Promise<string[]> {
    const task = await this.taskRepo.findOne({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.access.assertCanAccessProject(user, task.projectId);
    const rows = await this.taskTagRepo.find({ where: { taskId } });
    return rows.map((r) => r.tagId);
  }
}
