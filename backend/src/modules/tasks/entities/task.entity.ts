import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TaskPriority } from 'src/common/enums/task-priority.enum';
import { TaskStatus } from 'src/common/enums/task-status.enum';
import { ProjectEntity } from 'src/modules/projects/entities/project.entity';
import { StoryEntity } from 'src/modules/projects/entities/story.entity';
import { UserEntity } from 'src/modules/users/entities/user.entity';
import { SubTaskEntity } from './sub-task.entity';

@Entity({ name: 'tasks' })
export class TaskEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  projectId!: string;

  @Column({ type: 'uuid', nullable: true })
  storyId!: string | null;

  @Column({ type: 'uuid', nullable: true })
  assigneeId!: string | null;

  @Column({ type: 'uuid', nullable: true })
  dependsOnTaskId!: string | null;

  @Column({ length: 200 })
  title!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  @Column({ type: 'varchar', length: 32, default: TaskStatus.Todo })
  status!: TaskStatus;

  /** État du workflow dynamique (clé métier). Si null, dérivé de `status`. */
  @Column({ length: 64, nullable: true })
  workflowStateKey!: string | null;

  @Column({ type: 'varchar', length: 32, default: TaskPriority.Medium })
  priority!: TaskPriority;

  @Column({ type: 'date' })
  plannedStartDate!: string;

  @Column({ type: 'date' })
  plannedEndDate!: string;

  /** Baseline planning initial (Gantt / écart). */
  @Column({ type: 'date', nullable: true })
  baselinePlannedStartDate!: string | null;

  @Column({ type: 'date', nullable: true })
  baselinePlannedEndDate!: string | null;

  @Column({ type: 'date', nullable: true })
  actualStartDate!: string | null;

  @Column({ type: 'date', nullable: true })
  actualEndDate!: string | null;

  @Column({ type: 'int', default: 0 })
  planningGapDays!: number;

  @ManyToOne(() => ProjectEntity, (project) => project.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project!: ProjectEntity;

  @ManyToOne(() => StoryEntity, (story) => story.tasks, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'storyId' })
  story!: StoryEntity | null;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigneeId' })
  assignee!: UserEntity | null;

  @ManyToOne(() => TaskEntity, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'dependsOnTaskId' })
  dependsOnTask!: TaskEntity | null;

  @OneToMany(() => SubTaskEntity, (s) => s.task)
  subtasks!: SubTaskEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
