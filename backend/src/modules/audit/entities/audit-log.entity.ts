import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'audit_log_entries' })
@Index(['entityType', 'entityId'])
@Index(['projectId', 'createdAt'])
export class AuditLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  projectId!: string | null;

  @Column({ length: 64 })
  entityType!: string;

  @Column({ type: 'uuid' })
  entityId!: string;

  @Column({ length: 64 })
  action!: string;

  /** Résumé lisible soutenance — ex. champ modifié */
  @Column({ length: 500, default: '' })
  summary!: string;

  /** Détail JSON : { field, oldValue, newValue } ou liste */
  @Column({ type: 'text', default: '{}' })
  payloadJson!: string;

  @Column({ type: 'uuid' })
  actorUserId!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
