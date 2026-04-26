import { IsArray, IsDateString, IsIn, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class WeekEntryDto {
  @IsDateString()
  workDate!: string;

  @IsIn([0.5, 1])
  units!: number;
}

export class SubmitWeekDto {
  @IsUUID()
  userId!: string;

  @IsUUID()
  projectId!: string;

  @IsDateString()
  weekStart!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WeekEntryDto)
  entries!: WeekEntryDto[];
}
