import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ProjectEntity } from './project.entity';
import { StoryEntity } from './story.entity';

@Entity({ name: 'epics' })
export class EpicEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  projectId!: string;

  @Column({ length: 200 })
  title!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  @ManyToOne(() => ProjectEntity, (project) => project.epics, { onDelete: 'CASCADE' })
  project!: ProjectEntity;

  @OneToMany(() => StoryEntity, (story) => story.epic)
  stories!: StoryEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
