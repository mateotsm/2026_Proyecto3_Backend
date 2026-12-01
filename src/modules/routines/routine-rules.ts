import { BadRequestException } from '@nestjs/common';
import { ExerciseType, Intensity } from '../../common/enums/index.js';
import type { Exercise } from '../exercises/entities/exercise.entity.js';
import type {
  CreateRoutineDto,
  RoutineExerciseDto,
} from './dto/create-routine.dto.js';

/** RN-05 */
export const REST_BY_INTENSITY: Record<Intensity, number> = {
  [Intensity.SERIA]: 180,
  [Intensity.MODERADA]: 120,
  [Intensity.TRANQUILA]: 60,
};

export const MIN_DURATION_DAYS = 28;
export const MAX_DURATION_DAYS = 31;
export const FEATURED_PER_DAY = 2;

const fail = (message: string): never => {
  throw new BadRequestException(message);
};

/** RN-01: vigencia mensual. */
export function assertMonthlyPeriod(start: string, end: string) {
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000;
  if (days < MIN_DURATION_DAYS || days > MAX_DURATION_DAYS) {
    fail(
      `La rutina es mensual: la fecha de fin debe estar entre ${MIN_DURATION_DAYS} y ${MAX_DURATION_DAYS} días después del inicio`,
    );
  }
}

/** RN-03 y RN-04. La cantidad de días (RN-02) la controla el DTO. */
export function assertWeeklyRules({ dias }: Pick<CreateRoutineDto, 'dias'>) {
  const used = new Set<string>();
  dias.forEach((day, index) => {
    for (const group of day.gruposMusculares) {
      if (used.has(group)) {
        fail(`No se pueden repetir grupos musculares en la semana: ${group}`);
      }
      used.add(group);
    }
    const featured = day.ejercicios.filter((e) => e.esDestacado).length;
    if (featured !== FEATURED_PER_DAY) {
      fail(
        `El día ${index + 1} debe tener exactamente ${FEATURED_PER_DAY} ejercicios destacados (tiene ${featured})`,
      );
    }
  });
}

/** Completa la pauta de un ejercicio según su tipo (HU-08, RN-05). */
export function planExercise(
  dto: RoutineExerciseDto,
  exercise: Pick<Exercise, 'nombre' | 'tipo'>,
) {
  const base = {
    exerciseId: dto.exerciseId,
    series: dto.series,
    esDestacado: dto.esDestacado,
    pesoSugeridoKg: dto.pesoSugeridoKg ?? null,
  };

  if (exercise.tipo === ExerciseType.FUERZA) {
    const intensidad =
      dto.intensidad ?? fail(`Falta la intensidad de "${exercise.nombre}"`);
    return {
      ...base,
      intensidad,
      repeticiones:
        dto.repeticiones ??
        fail(`Faltan las repeticiones de "${exercise.nombre}"`),
      tiempoSegundos: null,
      descansoSegundos: REST_BY_INTENSITY[intensidad],
    };
  }

  if (dto.repeticiones == null && dto.tiempoSegundos == null) {
    fail(`"${exercise.nombre}" necesita un tiempo o repeticiones objetivo`);
  }
  return {
    ...base,
    intensidad: dto.intensidad ?? null,
    repeticiones: dto.repeticiones ?? null,
    tiempoSegundos: dto.tiempoSegundos ?? null,
    descansoSegundos:
      dto.descansoSegundos ?? fail(`Falta el descanso de "${exercise.nombre}"`),
  };
}
