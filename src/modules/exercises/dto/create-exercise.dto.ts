<<<<<<< HEAD
=======
import { Transform } from 'class-transformer';
>>>>>>> julian
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
<<<<<<< HEAD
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
=======
  MaxLength,
} from 'class-validator';
import { ExerciseType, MuscleGroup } from '../../../common/enums/index.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateExerciseDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(100)
  nombre: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'La descripción es obligatoria' })
  @MaxLength(1000)
  descripcion: string;

  @IsEnum(MuscleGroup)
  grupoMuscular: MuscleGroup;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  subgrupoMuscular?: string;

  @IsEnum(ExerciseType)
  tipo: ExerciseType;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  mediaUrl?: string;
}

export class UpdateMediaDto {
  /** `null` quita el recurso actual. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  mediaUrl: string | null;
>>>>>>> julian
}
