import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';
import { AutomationModule } from '../automation/automation.module';
import { ProjectsModule } from '../projects/projects.module';
import { TagsModule } from '../tags/tags.module';
import { WorkflowModule } from '../workflow/workflow.module';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { TaskEntity } from './entities/task.entity';
import { SubTaskEntity } from './entities/sub-task.entity';
import { TaskDependencyEntity } from './entities/task-dependency.entity';
import { SubTasksService } from './sub-tasks.service';
import { TaskDependenciesService } from './task-dependencies.service';
import { TaskPlanningService } from './task-planning.service';
import { TaskSearchService } from './task-search.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TaskEntity, SubTaskEntity, TaskDependencyEntity]),
    ProjectsModule,
    WorkflowModule,
    AuditModule,
    AutomationModule,
    TagsModule,
  ],
  controllers: [TasksController],
  providers: [
    TasksService,
    SubTasksService,
    TaskDependenciesService,
    TaskPlanningService,
    TaskSearchService,
  ],
  exports: [TasksService, SubTasksService, TaskDependenciesService, TaskPlanningService],
})
export class TasksModule {}
