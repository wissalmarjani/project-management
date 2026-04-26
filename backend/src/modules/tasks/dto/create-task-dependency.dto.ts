import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { TaskDependencyRelation } from 'src/common/enums/task-dependency-relation.enum';

export class CreateTaskDependencyDto {
  @IsUUID()
  projectId!: string;

  @IsUUID()
  predecessorTaskId!: string;

  @IsUUID()
  successorTaskId!: string;

  @IsEnum(TaskDependencyRelation)
  @IsOptional()
  relation?: TaskDependencyRelation;
}
