import { IsEnum, IsOptional } from 'class-validator';
import { ExerciseType, MuscleGroup } from '../../../common/enums/index.js';

export class FilterExercisesDto {
  @IsOptional()
<<<<<<< HEAD
  @IsEnum(MuscleGroup, {
    message: 'El grupo muscular de filtro debe ser válido',
  })
  grupoMuscular?: MuscleGroup;

  @IsOptional()
  @IsEnum(ExerciseType, {
    message: 'El tipo de filtro debe ser FUERZA o AEROBICO',
  })
=======
  @IsEnum(MuscleGroup)
  grupoMuscular?: MuscleGroup;

  @IsOptional()
  @IsEnum(ExerciseType)
>>>>>>> julian
  tipo?: ExerciseType;
}
