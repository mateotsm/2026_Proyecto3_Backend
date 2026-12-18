import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { ObjectiveType } from '../../../common/enums/index.js';
import { CreateRoutineDayDto } from './create-routine-day.dto.js';

export class CreateRoutineDto {
  @IsUUID('4', { message: 'El clienteId debe ser un UUID válido' })
  clienteId: string;

  @IsEnum(ObjectiveType, {
    message: 'El objetivo debe ser FUERZA o RESISTENCIA',
  })
  objetivoTipo: ObjectiveType;

  @IsOptional()
  @IsString({ message: 'La descripción del objetivo debe ser texto' })
  objetivoDescripcion?: string;

  @IsOptional()
  @IsNumber({}, { message: 'El IMC objetivo debe ser numérico' })
  @Min(10, { message: 'El IMC objetivo mínimo es 10' })
  @Max(60, { message: 'El IMC objetivo máximo es 60' })
  imcObjetivo?: number;

  @IsDateString({}, { message: 'fechaInicio debe tener formato ISO' })
  fechaInicio: string;

  @IsDateString({}, { message: 'fechaFin debe tener formato ISO' })
  fechaFin: string;

  @IsArray({ message: 'Los días deben enviarse como una lista' })
  @ArrayMinSize(2, {
    message: 'La rutina debe tener entre 2 y 5 días de entrenamiento por semana',
  })
  @ArrayMaxSize(5, {
    message: 'La rutina debe tener entre 2 y 5 días de entrenamiento por semana',
  })
  @ValidateNested({ each: true })
  @Type(() => CreateRoutineDayDto)
  dias: CreateRoutineDayDto[];
}
