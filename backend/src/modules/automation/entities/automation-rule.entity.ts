import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { AutomationTrigger } from 'src/common/enums/automation-trigger.enum';

@Entity({ name: 'automation_rules' })
export class AutomationRuleEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  projectId!: string | null;

  @Column({ length: 200 })
  name!: string;

  @Column({ type: 'varchar', length: 64 })
  trigger!: AutomationTrigger;

  /** Conditions JSON (ex: { "toStateKey": "Done", "delayDaysMin": 3 }) */
  @Column({ type: 'text', default: '{}' })
  conditionsJson!: string;

  /** Actions JSON (ex: { "notifyRoles": ["Manager"], "createNotification": true }) */
  @Column({ type: 'text', default: '{}' })
  actionsJson!: string;

  @Column({ default: true })
  enabled!: boolean;

  @Column({ type: 'int', default: 0 })
  priority!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
