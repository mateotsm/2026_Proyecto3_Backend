import { BadRequestException } from '@nestjs/common';
import { ExerciseType, FailureType } from '../../common/enums/index.js';
import type { Routine } from '../routines/entities/routine.entity.js';
import type { RegisterSetDto } from './dto/register-set.dto.js';

const fail = (message: string): never => {
  throw new BadRequestException(message);
};

const dayMonthYear = (iso: string) => iso.split('-').reverse().join('/');

/** RN-01: solo se entrena dentro de la vigencia de la rutina. */
export function assertRoutineInForce(
  { fechaInicio, fechaFin }: Pick<Routine, 'fechaInicio' | 'fechaFin'>,
  today: string,
) {
  if (today < fechaInicio) {
    fail(`Tu rutina empieza el ${dayMonthYear(fechaInicio)}`);
  }
  if (today > fechaFin) {
    fail(
      `Tu rutina venció el ${dayMonthYear(fechaFin)}. Pedile una nueva a tu entrenador`,
    );
  }
}

/** Valida y normaliza lo realizado en una serie según el tipo de ejercicio (HU-17, HU-18). */
export function performedSet(
  dto: RegisterSetDto,
  planned: { series: number; tipo: ExerciseType },
) {
  if (dto.numeroSerie > planned.series) {
    fail(`Este ejercicio tiene ${planned.series} series planificadas`);
  }
  const tipoFallo = dto.tipoFallo ?? FailureType.NINGUNO;

  if (planned.tipo === ExerciseType.FUERZA) {
    return {
      pesoRealKg:
        dto.pesoRealKg ??
        fail('Falta el peso levantado (0 si es con peso corporal)'),
      repeticionesReales:
        dto.repeticionesReales ?? fail('Faltan las repeticiones logradas'),
      tiempoRealSegundos: null,
      tipoFallo,
    };
  }

  if (dto.repeticionesReales == null && dto.tiempoRealSegundos == null) {
    fail('Indicá el tiempo o las repeticiones realizadas');
  }
  return {
    pesoRealKg: dto.pesoRealKg ?? 0,
    repeticionesReales: dto.repeticionesReales ?? null,
    tiempoRealSegundos: dto.tiempoRealSegundos ?? null,
    tipoFallo,
  };
}
