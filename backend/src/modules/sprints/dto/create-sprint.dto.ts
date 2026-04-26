import { IsString } from 'class-validator';

export class CreateSprintDto {
  @IsString()
  name!: string;

  @IsString()
  goal!: string;

}
