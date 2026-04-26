import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { SprintEntity } from './entities/sprint.entity';

@Injectable()
export class SprintsService {
  constructor(
    @InjectRepository(SprintEntity)
    private readonly repository: Repository<SprintEntity>,
  ) {}

  create(payload: CreateSprintDto): Promise<SprintEntity> {
    const item = this.repository.create(payload as Partial<SprintEntity>);
    return this.repository.save(item);
  }

  findAll(): Promise<SprintEntity[]> {
    return this.repository.find({ order: { createdAt: 'DESC' } });
  }
}
