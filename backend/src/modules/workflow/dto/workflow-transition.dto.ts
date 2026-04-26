import { IsOptional, IsString, Length } from 'class-validator';

export class WorkflowTransitionDto {
  @IsString()
  @Length(1, 64)
  toStateKey!: string;

  /** Commentaire de validation / transition (audit). */
  @IsString()
  @IsOptional()
  comment?: string;
}
