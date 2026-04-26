import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkloadController } from './workload.controller';
import { WorkloadService } from './workload.service';
import { WorkloadEntity } from './entities/workload.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WorkloadEntity])],
  controllers: [WorkloadController],
  providers: [WorkloadService],
  exports: [WorkloadService],
})
export class WorkloadModule {}
