import { IsString, MinLength } from 'class-validator';

export class AzureLoginDto {
  @IsString()
  @MinLength(20)
  token!: string;
}
