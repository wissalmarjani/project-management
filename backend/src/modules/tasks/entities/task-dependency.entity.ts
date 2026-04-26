import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { TaskDependencyRelation } from 'src/common/enums/task-dependency-relation.enum';
import { TaskEntity } from './task.entity';

@Entity({ name: 'task_dependencies' })
@Unique(['predecessorTaskId', 'successorTaskId'])
export class TaskDependencyEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  projectId!: string;

  @Column({ type: 'uuid' })
  predecessorTaskId!: string;

  @Column({ type: 'uuid' })
  successorTaskId!: string;

  @Column({ type: 'varchar', length: 32, default: TaskDependencyRelation.FinishToStart })
  relation!: TaskDependencyRelation;

  @ManyToOne(() => TaskEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'predecessorTaskId' })
  predecessor!: TaskEntity;

  @ManyToOne(() => TaskEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'successorTaskId' })
  successor!: TaskEntity;

  @CreateDateColumn()
  createdAt!: Date;
}
