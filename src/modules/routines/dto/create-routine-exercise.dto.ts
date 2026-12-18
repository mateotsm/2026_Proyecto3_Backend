import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsUUID,
  Min,
} from 'class-validator';
import { Intensity } from '../../../common/enums/index.js';

export class CreateRoutineExerciseDto {
  @IsUUID('4', { message: 'El exerciseId debe ser un UUID válido' })
  exerciseId: string;

  @IsInt({ message: 'El orden debe ser un número entero' })
  @Min(1, { message: 'El orden mínimo es 1' })
  orden: number;

  @IsInt({ message: 'Las series deben ser un número entero' })
  @Min(1, { message: 'Debe haber al menos 1 serie' })
  series: number;

  @IsOptional()
  @IsInt({ message: 'Las repeticiones deben ser un número entero' })
  @Min(1, { message: 'Las repeticiones mínimas son 1' })
  repeticiones?: number;

  @IsOptional()
  @IsInt({ message: 'El tiempo en segundos debe ser un número entero' })
  @Min(1, { message: 'El tiempo mínimo es 1 segundo' })
  tiempoSegundos?: number;

  @IsOptional()
  @IsNumber({}, { message: 'El peso sugerido debe ser numérico' })
  @Min(0, { message: 'El peso sugerido no puede ser negativo' })
  pesoSugeridoKg?: number;

  @IsOptional()
  @IsEnum(Intensity, {
    message: 'La intensidad debe ser SERIA, MODERADA o TRANQUILA',
  })
  intensidad?: Intensity;

  @IsOptional()
  @IsInt({ message: 'El descanso en segundos debe ser un número entero' })
  @Min(0, { message: 'El descanso no puede ser negativo' })
  descansoSegundos?: number;

  @IsBoolean({ message: 'esDestacado debe ser un booleano' })
  esDestacado: boolean;
}
