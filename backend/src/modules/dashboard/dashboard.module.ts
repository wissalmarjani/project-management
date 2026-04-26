import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectsModule } from 'src/modules/projects/projects.module';
import { ProjectEntity } from 'src/modules/projects/entities/project.entity';
import { TaskEntity } from 'src/modules/tasks/entities/task.entity';
import { TimesheetEntity } from 'src/modules/timesheets/entities/timesheet.entity';
import { WorkloadEntity } from 'src/modules/workload/entities/workload.entity';
import { UserEntity } from 'src/modules/users/entities/user.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ProjectEntity, TaskEntity, WorkloadEntity, TimesheetEntity, UserEntity]),
    ProjectsModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
