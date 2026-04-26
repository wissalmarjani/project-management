import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { WorkflowDefinitionEntity } from './workflow-definition.entity';

@Entity({ name: 'workflow_states' })
@Unique(['definitionId', 'key'])
export class WorkflowStateEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  definitionId!: string;

  @Column({ length: 64 })
  key!: string;

  @Column({ length: 200 })
  label!: string;

  @Column({ type: 'int', default: 0 })
  sortOrder!: number;

  /** backlog | indeterminate | done — pour rapports / Gantt */
  @Column({ length: 32, default: 'indeterminate' })
  category!: string;

  @ManyToOne(() => WorkflowDefinitionEntity, (d) => d.states, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'definitionId' })
  definition!: WorkflowDefinitionEntity;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
