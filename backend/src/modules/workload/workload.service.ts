import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateWorkloadDto } from './dto/create-workload.dto';
import { WorkloadEntity } from './entities/workload.entity';

@Injectable()
export class WorkloadService {
  constructor(
    @InjectRepository(WorkloadEntity)
    private readonly repository: Repository<WorkloadEntity>,
  ) {}

  create(payload: CreateWorkloadDto): Promise<WorkloadEntity> {
    const item = this.repository.create(payload as Partial<WorkloadEntity>);
    return this.repository.save(item);
  }

  findAll(): Promise<WorkloadEntity[]> {
    return this.repository.find({ order: { createdAt: 'DESC' } });
  }
}
