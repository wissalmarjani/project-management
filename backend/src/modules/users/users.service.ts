import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from 'src/common/enums/role.enum';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UserEntity } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async create(payload: CreateUserDto): Promise<UserEntity> {
    const passwordHash = await bcrypt.hash(payload.password, 10);
    const user = this.userRepository.create({
      email: payload.email,
      fullName: payload.fullName,
      role: payload.role,
      passwordHash,
    });
    return this.userRepository.save(user);
  }

  findAll(): Promise<UserEntity[]> {
    return this.userRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<UserEntity> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  count(): Promise<number> {
    return this.userRepository.count();
  }

  findByEmail(email: string): Promise<UserEntity | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async findOrCreateFromAzure(input: {
    email: string;
    fullName: string;
    azureObjectId: string;
  }): Promise<UserEntity> {
    const existing = await this.findByEmail(input.email);
    if (existing) {
      existing.azureObjectId = existing.azureObjectId ?? input.azureObjectId;
      existing.fullName = existing.fullName || input.fullName;
      return this.userRepository.save(existing);
    }

    const generatedPassword = await bcrypt.hash(input.azureObjectId, 10);
    const created = this.userRepository.create({
      email: input.email,
      fullName: input.fullName,
      azureObjectId: input.azureObjectId,
      passwordHash: generatedPassword,
      role: Role.Collaborateur,
    });
    return this.userRepository.save(created);
  }

  async updateRole(id: string, payload: UpdateUserRoleDto): Promise<UserEntity> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    user.role = payload.role;
    return this.userRepository.save(user);
  }
}
