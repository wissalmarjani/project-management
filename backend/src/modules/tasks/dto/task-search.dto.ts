import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';
import { TaskPriority } from 'src/common/enums/task-priority.enum';
import { TaskStatus } from 'src/common/enums/task-status.enum';
class TaskSearchFiltersDto {
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @IsEnum(TaskPriority)
  @IsOptional()
  priority?: TaskPriority;

  @IsString()
  @IsOptional()
  workflowStateKey?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  planningGapDaysMin?: number;

  @IsString()
  @IsOptional()
  titleContains?: string;
}

export class TaskSearchDto {
  @IsUUID()
  @IsOptional()
  projectId?: string;

  @ValidateNested()
  @Type(() => TaskSearchFiltersDto)
  @IsOptional()
  filters?: TaskSearchFiltersDto;

  @IsString()
  @IsOptional()
  query?: string;
}
