import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  Intensity,
  MuscleGroup,
  ObjectiveType,
} from '../../../common/enums/index.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class RoutineExerciseDto {
  @IsUUID()
  exerciseId: string;

  @IsInt()
  @Min(1, { message: 'Las series deben ser al menos 1' })
  @Max(20, { message: 'Las series no pueden superar 20' })
  series: number;

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'Las repeticiones deben ser al menos 1' })
  @Max(1000)
  repeticiones?: number;

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'El tiempo debe ser al menos 1 segundo' })
  @Max(36000)
  tiempoSegundos?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'El peso no puede ser negativo' })
  @Max(999.99)
  pesoSugeridoKg?: number;

  @IsOptional()
  @IsEnum(Intensity)
  intensidad?: Intensity;

  /** Solo se usa en aeróbicos; en fuerza lo define la intensidad. */
  @IsOptional()
  @IsInt()
  @Min(0, { message: 'El descanso no puede ser negativo' })
  @Max(3600)
  descansoSegundos?: number;

  @IsBoolean()
  esDestacado: boolean;
}

export class RoutineDayDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Cada día necesita al menos un grupo muscular' })
  @ArrayUnique({ message: 'Un día no puede repetir un grupo muscular' })
  @IsEnum(MuscleGroup, { each: true })
  gruposMusculares: MuscleGroup[];

  @IsArray()
  @ArrayMinSize(2, { message: 'Cada día necesita al menos 2 ejercicios' })
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => RoutineExerciseDto)
  ejercicios: RoutineExerciseDto[];
}

export class CreateRoutineDto {
  @IsUUID()
  clienteId: string;

  @Matches(DATE, { message: 'La fecha de inicio debe ser AAAA-MM-DD' })
  @IsISO8601({ strict: true }, { message: 'La fecha de inicio no existe' })
  fechaInicio: string;

  @Matches(DATE, { message: 'La fecha de fin debe ser AAAA-MM-DD' })
  @IsISO8601({ strict: true }, { message: 'La fecha de fin no existe' })
  fechaFin: string;

  @IsEnum(ObjectiveType)
  objetivoTipo: ObjectiveType;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  objetivoDescripcion?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(10, { message: 'El IMC objetivo mínimo es 10' })
  @Max(60, { message: 'El IMC objetivo máximo es 60' })
  imcObjetivo?: number;

  @IsArray()
  @ArrayMinSize(2, { message: 'La rutina debe tener entre 2 y 5 días' })
  @ArrayMaxSize(5, { message: 'La rutina debe tener entre 2 y 5 días' })
  @ValidateNested({ each: true })
  @Type(() => RoutineDayDto)
  dias: RoutineDayDto[];
}
