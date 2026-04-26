import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Role } from 'src/common/enums/role.enum';

@Entity({ name: 'users' })
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 200 })
  email!: string;

  @Column({ length: 150 })
  fullName!: string;

  @Column({ length: 255, default: '' })
  passwordHash!: string;

  @Column({ type: 'varchar', length: 80, nullable: true, unique: true })
  azureObjectId?: string | null;

  @Column({ type: 'varchar', length: 32, default: Role.Collaborateur })
  role!: Role;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
