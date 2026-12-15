import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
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
}
