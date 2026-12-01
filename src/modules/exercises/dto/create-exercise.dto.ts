import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ExerciseType, MuscleGroup } from '../../../common/enums/index.js';

export class CreateExerciseDto {
  @IsString({ message: 'El nombre debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El nombre del ejercicio es obligatorio' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  nombre: string;

  @IsOptional()
  @IsString({ message: 'La descripción debe ser una cadena de texto' })
  descripcion?: string;

  @IsEnum(MuscleGroup, {
    message: 'El grupo muscular debe ser válido',
  })
  grupoMuscular: MuscleGroup;

  @IsOptional()
  @IsString({ message: 'El subgrupo muscular debe ser una cadena de texto' })
  subgrupoMuscular?: string;

  @IsEnum(ExerciseType, {
    message: 'El tipo de ejercicio debe ser FUERZA o AEROBICO',
  })
  tipo: ExerciseType;
}
