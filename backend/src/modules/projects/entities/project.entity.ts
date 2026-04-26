import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ProjectStatus } from 'src/common/enums/project-status.enum';
import { EpicEntity } from './epic.entity';
import { TaskEntity } from 'src/modules/tasks/entities/task.entity';

@Entity({ name: 'projects' })
export class ProjectEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 200 })
  name!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  @Column({ type: 'varchar', length: 32, default: ProjectStatus.Planned })
  status!: ProjectStatus;

  @Column({ type: 'float', default: 0 })
  budgetPlanned!: number;

  @Column({ type: 'float', default: 0 })
  budgetConsumed!: number;

  @Column({ type: 'date' })
  plannedStartDate!: string;

  @Column({ type: 'date' })
  plannedEndDate!: string;

  @Column({ type: 'date', nullable: true })
  actualStartDate!: string | null;

  @Column({ type: 'date', nullable: true })
  actualEndDate!: string | null;

  @OneToMany(() => EpicEntity, (epic) => epic.project)
  epics!: EpicEntity[];

  @OneToMany(() => TaskEntity, (task) => task.project)
  tasks!: TaskEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
