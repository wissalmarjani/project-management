import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';
import { ProjectEntity } from 'src/modules/projects/entities/project.entity';
import { WorkflowStateEntity } from './workflow-state.entity';
import { WorkflowTransitionEntity } from './workflow-transition.entity';

@Entity({ name: 'workflow_definitions' })
@Unique(['projectId'])
export class WorkflowDefinitionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  projectId!: string;

  @Column({ length: 120, default: 'Default' })
  name!: string;

  @ManyToOne(() => ProjectEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project!: ProjectEntity;

  @OneToMany(() => WorkflowStateEntity, (s) => s.definition)
  states!: WorkflowStateEntity[];

  @OneToMany(() => WorkflowTransitionEntity, (t) => t.definition)
  transitions!: WorkflowTransitionEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
