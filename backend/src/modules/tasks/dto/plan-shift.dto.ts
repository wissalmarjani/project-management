import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional } from 'class-validator';

export class PlanShiftDto {
  @Type(() => Number)
  @IsInt()
  deltaDays!: number;

  @IsBoolean()
  @IsOptional()
  cascade?: boolean;
}
