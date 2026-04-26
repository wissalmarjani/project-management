import { IsDateString, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateTimesheetDto {
  @IsUUID()
  userId!: string;

  @IsUUID()
  projectId!: string;

  @IsIn([0.5, 1])
  units!: number;

  @IsDateString()
  workDate!: string;

  @IsDateString()
  weekStart!: string;

  @IsOptional()
  @IsString()
  dayLabel?: string;
}
