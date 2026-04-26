import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'timesheets' })
export class TimesheetEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  userId!: string;

  @Column({ type: 'uuid' })
  projectId!: string;

  @Column({ type: 'float', default: 0 })
  units!: number;

  @Column({ type: 'float', default: 0 })
  hours!: number;

  @Column({ type: 'date' })
  workDate!: string;

  @Column({ type: 'date' })
  weekStart!: string;

  @Column({ default: false })
  isValidated!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
