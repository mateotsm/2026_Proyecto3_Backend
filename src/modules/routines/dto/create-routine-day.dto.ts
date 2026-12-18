import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { MuscleGroup } from '../../../common/enums/index.js';
import { CreateRoutineExerciseDto } from './create-routine-exercise.dto.js';

export class CreateRoutineDayDto {
  @IsInt({ message: 'El número de día debe ser un entero' })
  @Min(1, { message: 'El número de día mínimo es 1' })
  @Max(5, { message: 'El número de día máximo es 5' })
  diaNumero: number;

  @IsEnum(MuscleGroup, { message: 'El grupo muscular debe ser válido' })
  grupoMuscular: MuscleGroup;

  @IsArray({ message: 'Los ejercicios deben enviarse como una lista' })
  @ArrayMinSize(2, {
    message: 'Cada día debe tener al menos 2 ejercicios para cumplir con los destacados',
  })
  @ValidateNested({ each: true })
  @Type(() => CreateRoutineExerciseDto)
  ejercicios: CreateRoutineExerciseDto[];
}
