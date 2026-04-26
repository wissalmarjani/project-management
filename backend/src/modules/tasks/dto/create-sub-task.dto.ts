import { IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Length, Min } from 'class-validator';
import { TaskStatus } from 'src/common/enums/task-status.enum';

export class CreateSubTaskDto {
  @IsString()
  @Length(1, 200)
  title!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @IsInt()
  @Min(0)
  @IsOptional()
  sortOrder?: number;

  @IsUUID()
  @IsOptional()
  assigneeId?: string | null;

  @IsDateString()
  @IsOptional()
  plannedStartDate?: string | null;

  @IsDateString()
  @IsOptional()
  plannedEndDate?: string | null;
}
