import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';
import { UsersModule } from '../users/users.module';
import { SubTaskEntity } from '../tasks/entities/sub-task.entity';
import { TaskEntity } from '../tasks/entities/task.entity';
import { WorkloadEntity } from '../workload/entities/workload.entity';
import { EpicEntity } from './entities/epic.entity';
import { ProjectMemberEntity } from './entities/project-member.entity';
import { ProjectEntity } from './entities/project.entity';
import { StoryEntity } from './entities/story.entity';
import { ProjectAccessService } from './project-access.service';
import { ProjectInsightsService } from './project-insights.service';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProjectEntity,
      EpicEntity,
      StoryEntity,
      TaskEntity,
      SubTaskEntity,
      ProjectMemberEntity,
      WorkloadEntity,
    ]),
    UsersModule,
    AuditModule,
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectAccessService, ProjectInsightsService],
  exports: [ProjectsService, ProjectAccessService],
})
export class ProjectsModule {}
