import { IsString, IsUUID, Length } from 'class-validator';

export class CreateEpicDto {
  @IsUUID()
  projectId!: string;

  @IsString()
  @Length(3, 200)
  title!: string;

  @IsString()
  description!: string;
}
