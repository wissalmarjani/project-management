import { IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreateTagDto {
  @IsUUID()
  projectId!: string;

  @IsString()
  @Length(1, 80)
  name!: string;

  @IsString()
  @IsOptional()
  @Length(3, 32)
  color?: string;
}
