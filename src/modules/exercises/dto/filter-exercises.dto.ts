import { IsEnum, IsOptional } from 'class-validator';
import { ExerciseType, MuscleGroup } from '../../../common/enums/index.js';

export class FilterExercisesDto {
  @IsOptional()
  @IsEnum(MuscleGroup)
  grupoMuscular?: MuscleGroup;

  @IsOptional()
  @IsEnum(ExerciseType)
  tipo?: ExerciseType;
}
