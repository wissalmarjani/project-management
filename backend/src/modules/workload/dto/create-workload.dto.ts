import { IsNumber, IsString } from 'class-validator';

export class CreateWorkloadDto {
  @IsString()
  userId!: string;

  @IsNumber()
  capacityHours!: number;

  @IsNumber()
  allocatedHours!: number;

}
