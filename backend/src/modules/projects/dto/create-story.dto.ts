import { IsString, IsUUID, Length } from 'class-validator';

export class CreateStoryDto {
  @IsUUID()
  epicId!: string;

  @IsString()
  @Length(3, 200)
  title!: string;

  @IsString()
  description!: string;
}
