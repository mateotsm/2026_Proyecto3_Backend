import {
  ExerciseType,
  FailureType,
  ObjectiveType,
} from '../../common/enums/index.js';
import type { SetLog } from './entities/set-log.entity.js';

export interface DatedSet extends Pick<
  SetLog,
  'pesoRealKg' | 'repeticionesReales' | 'tiempoRealSegundos' | 'tipoFallo'
> {
  fecha: string;
}

export interface Target {
  objetivo: ObjectiveType;
  tipo: ExerciseType;
  repeticiones: number | null;
  tiempoSegundos: number | null;
}

const highest = (values: (number | null)[]) => {
  const present = values.filter((value) => value !== null);
  return present.length ? Math.max(...present) : null;
};

/** Lo mejor de cada sesión, de la más antigua a la más reciente (HU-23). */
export function bySession(sets: DatedSet[]) {
  const dates = [...new Set(sets.map((s) => s.fecha))].sort();
  return dates.map((fecha) => {
    const day = sets.filter((s) => s.fecha === fecha);
    return {
      fecha,
      pesoMaxKg: Math.max(...day.map((s) => s.pesoRealKg)),
      repeticionesMax: highest(day.map((s) => s.repeticionesReales)),
      tiempoMaxSegundos: highest(day.map((s) => s.tiempoRealSegundos)),
    };
  });
}

const reaches = (value: number | null, goal: number | null) =>
  goal !== null && value !== null && value >= goal;

/**
 * Objetivos según el glosario del dominio. El peso inicial es el máximo de la
 * primera sesión registrada en la rutina.
 * - Aeróbico: alcanzar el tiempo o las repeticiones objetivo.
 * - Fuerza: superar el peso inicial llegando al fallo muscular.
 * - Resistencia: sin bajar del peso inicial, las repeticiones objetivo hasta el
 *   fallo técnico. Con peso corporal alcanza con las repeticiones.
 */
export function goalReached(target: Target, sets: DatedSet[]) {
  if (sets.length === 0) return false;

  if (target.tipo === ExerciseType.AEROBICO) {
    return sets.some(
      (s) =>
        reaches(s.tiempoRealSegundos, target.tiempoSegundos) ||
        reaches(s.repeticionesReales, target.repeticiones),
    );
  }

  const [first] = bySession(sets);
  const initial = first.pesoMaxKg;

  if (target.objetivo === ObjectiveType.FUERZA) {
    return sets.some(
      (s) =>
        s.fecha > first.fecha &&
        s.pesoRealKg > initial &&
        s.tipoFallo === FailureType.FALLO_MUSCULAR,
    );
  }

  return sets.some(
    (s) =>
      s.pesoRealKg >= initial &&
      reaches(s.repeticionesReales, target.repeticiones) &&
      (initial === 0 || s.tipoFallo === FailureType.FALLO_TECNICO),
  );
}
