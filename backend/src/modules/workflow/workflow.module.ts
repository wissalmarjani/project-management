import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectsModule } from '../projects/projects.module';
import { TaskEntity } from '../tasks/entities/task.entity';
import { TimesheetEntity } from '../timesheets/entities/timesheet.entity';
import { WorkflowDefinitionEntity } from './entities/workflow-definition.entity';
import { WorkflowStateEntity } from './entities/workflow-state.entity';
import { WorkflowTransitionEntity } from './entities/workflow-transition.entity';
import { WorkflowService } from './workflow.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WorkflowDefinitionEntity,
      WorkflowStateEntity,
      WorkflowTransitionEntity,
      TaskEntity,
      TimesheetEntity,
    ]),
    ProjectsModule,
  ],
  providers: [WorkflowService],
  exports: [WorkflowService],
})
export class WorkflowModule {}
