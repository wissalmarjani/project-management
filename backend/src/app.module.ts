import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { SprintsModule } from './modules/sprints/sprints.module';
import { TimesheetsModule } from './modules/timesheets/timesheets.module';
import { WorkloadModule } from './modules/workload/workload.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { UserEntity } from './modules/users/entities/user.entity';
import { ProjectEntity } from './modules/projects/entities/project.entity';
import { TaskEntity } from './modules/tasks/entities/task.entity';
import { SubTaskEntity } from './modules/tasks/entities/sub-task.entity';
import { TaskDependencyEntity } from './modules/tasks/entities/task-dependency.entity';
import { SprintEntity } from './modules/sprints/entities/sprint.entity';
import { TimesheetEntity } from './modules/timesheets/entities/timesheet.entity';
import { WorkloadEntity } from './modules/workload/entities/workload.entity';
import { NotificationEntity } from './modules/notifications/entities/notification.entity';
import { EpicEntity } from './modules/projects/entities/epic.entity';
import { ProjectMemberEntity } from './modules/projects/entities/project-member.entity';
import { StoryEntity } from './modules/projects/entities/story.entity';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DevSeedModule } from './database/dev-seed.module';
import { HealthController } from './health.controller';
import { AutomationRuleEntity } from './modules/automation/entities/automation-rule.entity';
import { AuditLogEntity } from './modules/audit/entities/audit-log.entity';
import { SavedFilterEntity } from './modules/filters/entities/saved-filter.entity';
import { TagEntity } from './modules/tags/entities/tag.entity';
import { TaskTagEntity } from './modules/tags/entities/task-tag.entity';
import { WorkflowDefinitionEntity } from './modules/workflow/entities/workflow-definition.entity';
import { WorkflowStateEntity } from './modules/workflow/entities/workflow-state.entity';
import { WorkflowTransitionEntity } from './modules/workflow/entities/workflow-transition.entity';

const typeOrmEntities = [
  UserEntity,
  ProjectEntity,
  EpicEntity,
  StoryEntity,
  ProjectMemberEntity,
  TaskEntity,
  SubTaskEntity,
  TaskDependencyEntity,
  SprintEntity,
  TimesheetEntity,
  WorkloadEntity,
  NotificationEntity,
  WorkflowDefinitionEntity,
  WorkflowStateEntity,
  WorkflowTransitionEntity,
  AutomationRuleEntity,
  AuditLogEntity,
  TagEntity,
  TaskTagEntity,
  SavedFilterEntity,
];

@Module({
  controllers: [HealthController],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const useSqlite = config.get<string>('DATABASE_USE_SQLITE') === 'true';
        if (useSqlite) {
          return {
            type: 'sqlite' as const,
            database: config.get<string>('SQLITE_PATH', 'si-projects-local.sqlite'),
            entities: typeOrmEntities,
            synchronize: true,
          };
        }
        return {
          type: 'postgres' as const,
          host: config.get<string>('DATABASE_HOST', 'localhost'),
          port: Number(config.get<string>('DATABASE_PORT', '5432')),
          username: config.get<string>('DATABASE_USER', 'postgres'),
          password: config.get<string>('DATABASE_PASSWORD', 'postgres'),
          database: config.get<string>('DATABASE_NAME', 'si_projects'),
          entities: typeOrmEntities,
          synchronize: true,
        };
      },
    }),
    AuthModule,
    UsersModule,
    ProjectsModule,
    TasksModule,
    SprintsModule,
    TimesheetsModule,
    WorkloadModule,
    NotificationsModule,
    DashboardModule,
    DevSeedModule,
  ],
})
export class AppModule {}
