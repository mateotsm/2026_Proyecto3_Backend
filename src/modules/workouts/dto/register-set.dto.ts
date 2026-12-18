import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { FailureType } from '../../../common/enums/index.js';

export class RegisterSetDto {
  @IsUUID()
  routineExerciseId: string;

  @IsInt()
  @Min(1, { message: 'El número de serie empieza en 1' })
  @Max(20)
  numeroSerie: number;

  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El peso admite hasta 2 decimales' },
  )
  @Min(0, { message: 'El peso no puede ser negativo' })
  @Max(999.99, { message: 'El peso no puede superar 999,99 kg' })
  pesoRealKg?: number;

  /** Admite 0: la serie se intentó y no salió ninguna repetición. */
  @IsOptional()
  @IsInt({ message: 'Las repeticiones deben ser un número entero' })
  @Min(0, { message: 'Las repeticiones no pueden ser negativas' })
  @Max(1000)
  repeticionesReales?: number;

  @IsOptional()
  @IsInt({ message: 'El tiempo debe ser en segundos enteros' })
  @Min(1, { message: 'El tiempo debe ser al menos 1 segundo' })
  @Max(36000)
  tiempoRealSegundos?: number;

  @IsOptional()
  @IsEnum(FailureType)
  tipoFallo?: FailureType;
}
