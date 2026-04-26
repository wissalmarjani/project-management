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

@Entity({ name: 'workflow_transitions' })
@Unique(['definitionId', 'fromStateKey', 'toStateKey'])
export class WorkflowTransitionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  definitionId!: string;

  @Column({ length: 64 })
  fromStateKey!: string;

  @Column({ length: 64 })
  toStateKey!: string;

  @Column({ length: 200 })
  name!: string;

  /** JSON : liste de noms de rôles autorisés (vide = tous les rôles métier du projet). */
  @Column({ type: 'text', default: '[]' })
  allowedRolesJson!: string;

  /** JSON : champs obligatoires sur la tâche avant transition — ex. ["actualEndDate","timesheetHours"] */
  @Column({ type: 'text', default: '[]' })
  requiredFieldsJson!: string;

  /** Si true : transition réservée aux rôles managériaux (validation). */
  @Column({ default: false })
  requiresManagerValidation!: boolean;

  @ManyToOne(() => WorkflowDefinitionEntity, (d) => d.transitions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'definitionId' })
  definition!: WorkflowDefinitionEntity;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
