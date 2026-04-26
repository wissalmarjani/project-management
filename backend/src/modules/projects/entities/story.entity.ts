import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TaskEntity } from 'src/modules/tasks/entities/task.entity';
import { EpicEntity } from './epic.entity';

@Entity({ name: 'stories' })
export class StoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  epicId!: string;

  @Column({ length: 200 })
  title!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  @ManyToOne(() => EpicEntity, (epic) => epic.stories, { onDelete: 'CASCADE' })
  epic!: EpicEntity;

  @OneToMany(() => TaskEntity, (task) => task.story)
  tasks!: TaskEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
