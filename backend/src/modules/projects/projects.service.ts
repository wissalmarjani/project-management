import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Role } from 'src/common/enums/role.enum';
import type { JwtUser } from 'src/common/types/jwt-user';
import { UsersService } from '../users/users.service';
import { SubTaskEntity } from '../tasks/entities/sub-task.entity';
import { TaskEntity } from '../tasks/entities/task.entity';
import { AddProjectMemberDto } from './dto/add-project-member.dto';
import { CreateEpicDto } from './dto/create-epic.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateStoryDto } from './dto/create-story.dto';
import { UpdateEpicDto } from './dto/update-epic.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateStoryDto } from './dto/update-story.dto';
import { EpicEntity } from './entities/epic.entity';
import { ProjectMemberEntity } from './entities/project-member.entity';
import { ProjectEntity } from './entities/project.entity';
import { StoryEntity } from './entities/story.entity';
import { ProjectAccessService } from './project-access.service';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(ProjectEntity)
    private readonly projectsRepo: Repository<ProjectEntity>,
    @InjectRepository(EpicEntity)
    private readonly epicsRepo: Repository<EpicEntity>,
    @InjectRepository(StoryEntity)
    private readonly storiesRepo: Repository<StoryEntity>,
    @InjectRepository(TaskEntity)
    private readonly tasksRepo: Repository<TaskEntity>,
    @InjectRepository(SubTaskEntity)
    private readonly subTasksRepo: Repository<SubTaskEntity>,
    @InjectRepository(ProjectMemberEntity)
    private readonly membersRepo: Repository<ProjectMemberEntity>,
    private readonly access: ProjectAccessService,
    private readonly usersService: UsersService,
  ) {}

  createProject(payload: CreateProjectDto): Promise<ProjectEntity> {
    const project = this.projectsRepo.create({
      ...payload,
      description: payload.description ?? '',
      actualStartDate: payload.actualStartDate ?? null,
      actualEndDate: payload.actualEndDate ?? null,
    });
    return this.projectsRepo.save(project);
  }

  /**
   * Liste des projets. Sans `user` (ex. seed interne) : tous les projets.
   * Avec `user` : filtré pour Collaborateur / Externe selon les affectations.
   */
  async findAllProjects(user?: JwtUser): Promise<ProjectEntity[]> {
    if (!user) {
      return this.projectsRepo.find({ order: { createdAt: 'DESC' } });
    }
    const allowed = await this.access.filterProjectIdsForUser(user);
    if (allowed === null) {
      return this.projectsRepo.find({ order: { createdAt: 'DESC' } });
    }
    if (allowed.length === 0) return [];
    return this.projectsRepo.find({
      where: { id: In(allowed) },
      order: { createdAt: 'DESC' },
    });
  }

  async findProjectById(id: string, user: JwtUser): Promise<ProjectEntity> {
    const project = await this.projectsRepo.findOne({
      where: { id },
      relations: ['epics', 'epics.stories', 'tasks'],
    });
    if (!project) throw new NotFoundException('Project not found');
    await this.access.assertCanAccessProject(user, id);
    return project;
  }

  async findProjectHierarchy(projectId: string, user: JwtUser) {
    const project = await this.projectsRepo.findOne({
      where: { id: projectId },
      relations: ['epics', 'epics.stories'],
    });
    if (!project) throw new NotFoundException('Project not found');
    await this.access.assertCanAccessProject(user, projectId);

    const tasks = await this.tasksRepo.find({ where: { projectId }, order: { createdAt: 'ASC' } });
    const taskIds = tasks.map((t) => t.id);
    const subtasks =
      taskIds.length === 0
        ? []
        : await this.subTasksRepo.find({
            where: { taskId: In(taskIds) },
            order: { sortOrder: 'ASC', createdAt: 'ASC' },
          });

    const subtasksByTask = new Map<string, SubTaskEntity[]>();
    for (const st of subtasks) {
      const list = subtasksByTask.get(st.taskId) ?? [];
      list.push(st);
      subtasksByTask.set(st.taskId, list);
    }

    const mapTask = (t: TaskEntity) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority,
      storyId: t.storyId,
      projectId: t.projectId,
      assigneeId: t.assigneeId,
      dependsOnTaskId: t.dependsOnTaskId,
      plannedStartDate: t.plannedStartDate,
      plannedEndDate: t.plannedEndDate,
      actualStartDate: t.actualStartDate,
      actualEndDate: t.actualEndDate,
      planningGapDays: t.planningGapDays,
      subtasks: (subtasksByTask.get(t.id) ?? []).map((s) => ({
        id: s.id,
        title: s.title,
        description: s.description,
        status: s.status,
        sortOrder: s.sortOrder,
        assigneeId: s.assigneeId,
        plannedStartDate: s.plannedStartDate,
        plannedEndDate: s.plannedEndDate,
      })),
    });

    const epics = (project.epics ?? [])
      .slice()
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((epic) => ({
        id: epic.id,
        title: epic.title,
        description: epic.description,
        stories: (epic.stories ?? [])
          .slice()
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
          .map((story) => ({
            id: story.id,
            title: story.title,
            description: story.description,
            tasks: tasks.filter((t) => t.storyId === story.id).map(mapTask),
          })),
      }));

    return {
      project: {
        id: project.id,
        name: project.name,
        description: project.description,
        status: project.status,
        plannedStartDate: project.plannedStartDate,
        plannedEndDate: project.plannedEndDate,
      },
      epics,
      orphanTasks: tasks.filter((t) => !t.storyId).map(mapTask),
    };
  }

  async updateProject(id: string, payload: UpdateProjectDto, user: JwtUser): Promise<ProjectEntity> {
    await this.access.assertCanAccessProject(user, id);
    const project = await this.projectsRepo.findOne({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');
    Object.assign(project, payload);
    return this.projectsRepo.save(project);
  }

  async deleteProject(id: string, user: JwtUser): Promise<void> {
    await this.access.assertCanAccessProject(user, id);
    await this.projectsRepo.delete(id);
  }

  async createEpic(payload: CreateEpicDto, user: JwtUser): Promise<EpicEntity> {
    await this.access.assertCanAccessProject(user, payload.projectId);
    return this.epicsRepo.save(this.epicsRepo.create(payload));
  }

  async updateEpic(id: string, payload: UpdateEpicDto, user: JwtUser): Promise<EpicEntity> {
    const epic = await this.epicsRepo.findOne({ where: { id } });
    if (!epic) throw new NotFoundException('Epic not found');
    await this.access.assertCanAccessProject(user, epic.projectId);
    if (payload.projectId && payload.projectId !== epic.projectId) {
      await this.access.assertCanAccessProject(user, payload.projectId);
    }
    Object.assign(epic, payload);
    return this.epicsRepo.save(epic);
  }

  async deleteEpic(id: string, user: JwtUser): Promise<void> {
    const epic = await this.epicsRepo.findOne({ where: { id } });
    if (!epic) throw new NotFoundException('Epic not found');
    await this.access.assertCanAccessProject(user, epic.projectId);
    await this.epicsRepo.delete(id);
  }

  async createStory(payload: CreateStoryDto, user: JwtUser): Promise<StoryEntity> {
    const epic = await this.epicsRepo.findOne({ where: { id: payload.epicId } });
    if (!epic) throw new NotFoundException('Epic not found');
    await this.access.assertCanAccessProject(user, epic.projectId);
    return this.storiesRepo.save(this.storiesRepo.create(payload));
  }

  async updateStory(id: string, payload: UpdateStoryDto, user: JwtUser): Promise<StoryEntity> {
    const story = await this.storiesRepo.findOne({ where: { id } });
    if (!story) throw new NotFoundException('Story not found');
    const epic = await this.epicsRepo.findOne({ where: { id: story.epicId } });
    if (!epic) throw new NotFoundException('Epic not found');
    await this.access.assertCanAccessProject(user, epic.projectId);
    if (payload.epicId && payload.epicId !== story.epicId) {
      const newEpic = await this.epicsRepo.findOne({ where: { id: payload.epicId } });
      if (!newEpic) throw new NotFoundException('Epic not found');
      await this.access.assertCanAccessProject(user, newEpic.projectId);
    }
    Object.assign(story, payload);
    return this.storiesRepo.save(story);
  }

  async deleteStory(id: string, user: JwtUser): Promise<void> {
    const story = await this.storiesRepo.findOne({ where: { id } });
    if (!story) throw new NotFoundException('Story not found');
    const epic = await this.epicsRepo.findOne({ where: { id: story.epicId } });
    if (!epic) throw new NotFoundException('Epic not found');
    await this.access.assertCanAccessProject(user, epic.projectId);
    await this.storiesRepo.delete(id);
  }

  async listProjectMembers(projectId: string, user: JwtUser) {
    await this.access.assertCanAccessProject(user, projectId);
    const rows = await this.membersRepo.find({
      where: { projectId },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      email: r.user.email,
      fullName: r.user.fullName,
      role: r.user.role,
      createdAt: r.createdAt,
    }));
  }

  async addProjectMember(projectId: string, dto: AddProjectMemberDto, actor: JwtUser): Promise<ProjectMemberEntity> {
    if (actor.role !== Role.Admin) {
      throw new ForbiddenException('Seul un administrateur peut affecter du personnel à un projet.');
    }
    const project = await this.projectsRepo.findOne({ where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');
    await this.usersService.findOne(dto.userId);
    const existing = await this.membersRepo.findOne({ where: { projectId, userId: dto.userId } });
    if (existing) return existing;
    return this.membersRepo.save(this.membersRepo.create({ projectId, userId: dto.userId }));
  }

  async removeProjectMember(projectId: string, memberUserId: string, actor: JwtUser): Promise<void> {
    if (actor.role !== Role.Admin) {
      throw new ForbiddenException('Seul un administrateur peut retirer un membre du projet.');
    }
    const project = await this.projectsRepo.findOne({ where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');
    await this.membersRepo.delete({ projectId, userId: memberUserId });
  }
}
